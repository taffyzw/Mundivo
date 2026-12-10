import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import crypto from "crypto";
import fs from "fs";
import multer from "multer";

dotenv.config();

dotenv.config({ path: '.env.local', override: false });

const app = express();
const PORT = 3000;

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use(express.json({ limit: "25mb" }));

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads", "documents");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${crypto.randomUUID()}${ext.toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes: Record<string, string[]> = {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    };
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes[file.mimetype]?.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Allowed: PDF, JPG, PNG, DOC, DOCX"));
    }
  },
});

/**
 * Authentication is deliberately server-owned: the browser only receives an
 * opaque, httpOnly session cookie. Password hashes and session identifiers are
 * never written to the React bundle or localStorage.
 *
 * This in-memory store is suitable for the current single-instance prototype.
 * Deployments should replace it with a shared database/session store before
 * running more than one server instance.
 */
type AccountRole = "farmer" | "investor" | "admin";
type Account = { id: string; name: string; email: string; role: AccountRole; passwordHash: string; createdAt: string };
type Session = { userId: string; expiresAt: number };
const accounts = new Map<string, Account>();
const sessions = new Map<string, Session>();
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const SESSION_COOKIE = "farnivo_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

function normaliseEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function publicUser(account: Account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    phone: "",
    country: "Zimbabwe",
    city: "Zimbabwe",
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(account.name)}&background=1B4332&color=fff&bold=true`,
    bio: account.role === "farmer" ? "Zimbabwean farmer on Mundivo." : "Investor supporting Zimbabwean agriculture.",
    verified: false,
    verificationStatus: "pending",
    status: "active",
    accountStatus: "active",
    createdAt: account.createdAt,
  };
}

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, expected] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
}

function readCookie(header?: string) {
  const match = header?.split(";").map((entry) => entry.trim()).find((entry) => entry.startsWith(`${SESSION_COOKIE}=`));
  return match?.slice(SESSION_COOKIE.length + 1);
}

function sessionCookie(value: string, maxAge = SESSION_TTL_MS) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(maxAge / 1000)}${secure}`;
}

function getSessionUser(req: express.Request) {
  const token = readCookie(req.headers.cookie);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return [...accounts.values()].find((account) => account.id === session.userId) ?? null;
}

function requireAuth(req: express.Request, res: express.Response) {
  const account = getSessionUser(req);
  if (!account) {
    res.status(401).json({ error: "Authentication required." });
    return null;
  }
  return account;
}

function requireAdmin(req: express.Request, res: express.Response) {
  const account = requireAuth(req, res);
  if (!account) return null;
  if (account.role !== "admin") {
    res.status(403).json({ error: "Administrator access required." });
    return null;
  }
  return account;
}

function createSession(account: Account, res: express.Response) {
  const token = crypto.randomBytes(32).toString("base64url");
  sessions.set(token, { userId: account.id, expiresAt: Date.now() + SESSION_TTL_MS });
  res.setHeader("Set-Cookie", sessionCookie(token));
}

function validatePassword(password: unknown) {
  return typeof password === "string" && password.length >= 12 && password.length <= 128 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

function checkAuthRateLimit(req: express.Request, res: express.Response) {
  const key = req.ip || "unknown";
  const now = Date.now();
  const current = authAttempts.get(key);
  if (!current || current.resetAt < now) {
    authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  current.count += 1;
  if (current.count > 12) {
    res.status(429).json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." });
    return false;
  }
  return true;
}

app.post("/api/auth/register", (req, res) => {
  if (!checkAuthRateLimit(req, res)) return;
  const { name, password, role } = req.body || {};
  const email = normaliseEmail(req.body?.email);
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) return res.status(400).json({ error: "Enter a valid full name." });
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return res.status(400).json({ error: "Enter a valid email address." });
  // Administrative accounts must be provisioned server-side, never through public registration.
  if (role !== "farmer" && role !== "investor") return res.status(400).json({ error: "Choose Farmer or Investor." });
  if (!validatePassword(password)) return res.status(400).json({ error: "Use 12+ characters with upper-case, lower-case, and a number." });
  if (accounts.has(email)) return res.status(409).json({ error: "An account already exists for this email. Please sign in." });

  const account: Account = { id: crypto.randomUUID(), name: name.trim(), email, role, passwordHash: hashPassword(password), createdAt: new Date().toISOString().slice(0, 10) };
  accounts.set(email, account);
  createSession(account, res);
  return res.status(201).json({ user: publicUser(account) });
});

app.post("/api/auth/login", (req, res) => {
  if (!checkAuthRateLimit(req, res)) return;
  const email = normaliseEmail(req.body?.email);
  const password = req.body?.password;
  const requestedRole = req.body?.role;
  const account = accounts.get(email);
  // Deliberately use the same response for missing accounts and bad passwords.
  if (!account || typeof password !== "string" || !verifyPassword(password, account.passwordHash)) return res.status(401).json({ error: "Email or password is incorrect." });
  if (requestedRole !== account.role) return res.status(403).json({ error: `This account is registered as a ${account.role}. Use the ${account.role} sign-in.` });
  createSession(account, res);
  return res.json({ user: publicUser(account) });
});

app.get("/api/auth/session", (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: "No active session." });
  return res.json({ user: publicUser(account) });
});

app.post("/api/auth/logout", (req, res) => {
  const token = readCookie(req.headers.cookie);
  if (token) sessions.delete(token);
  res.setHeader("Set-Cookie", sessionCookie("", 0));
  return res.status(204).end();
});

const initialAdminEmail = normaliseEmail(process.env.ADMIN_EMAIL);
const initialAdminPassword = process.env.ADMIN_PASSWORD;
if (initialAdminEmail && initialAdminPassword) {
  if (!validatePassword(initialAdminPassword)) {
    throw new Error("ADMIN_PASSWORD must meet the application password requirements.");
  }
  const existingAdmin = accounts.get(initialAdminEmail);
  if (existingAdmin && existingAdmin.role !== "admin") {
    throw new Error("ADMIN_EMAIL is already assigned to a non-admin account.");
  }
  if (!existingAdmin) {
    const initialAdmin: Account = {
      id: crypto.randomUUID(),
      name: process.env.ADMIN_NAME?.trim() || "Mundivo Administrator",
      email: initialAdminEmail,
      role: "admin",
      passwordHash: hashPassword(initialAdminPassword),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    accounts.set(initialAdminEmail, initialAdmin);
  }
}

// Group project MVP persistence: in-memory maps intentionally kept server-side so this
// prototype can migrate to a durable database without changing the API contract.
type GroupProjectStatus = "DRAFT" | "PENDING_REVIEW" | "OPEN" | "FULLY_FUNDED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
type GroupProjectVerificationStatus = "draft" | "pending" | "approved" | "rejected";
type GroupProjectCommitmentStatus = "COMMITTED" | "CANCELLED" | "COMPLETED";

type GroupProjectRecord = {
  id: string;
  farmId: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  projectName: string;
  description: string;
  cropType: string;
  location: string;
  farmSize: number;
  fundingTarget: number;
  minimumContribution: number;
  maximumContribution?: number;
  projectDuration: number;
  expectedProduction: string;
  expectedRevenue: number;
  projectedInvestorReturn: number;
  status: GroupProjectStatus;
  amountCommitted: number;
  numberOfInvestors: number;
  createdDate: string;
  verificationStatus: GroupProjectVerificationStatus;
  rejectionReason?: string;
  images: string[];
  publicFarmerName?: string;
  publicFarmName?: string;
  verificationBadge?: string;
};

type GroupProjectCommitmentRecord = {
  id: string;
  projectId: string;
  investorId: string;
  investorName: string;
  amount: number;
  commitmentDate: string;
  status: GroupProjectCommitmentStatus;
  projectName?: string;
};

const groupProjects = new Map<string, GroupProjectRecord>();
const groupProjectCommitments = new Map<string, GroupProjectCommitmentRecord>();

function normaliseProjectPayload(body: any) {
  return {
    farmId: typeof body?.farmId === 'string' ? body.farmId.trim() : '',
    farmName: typeof body?.farmName === 'string' ? body.farmName.trim() : '',
    projectName: typeof body?.projectName === 'string' ? body.projectName.trim() : '',
    description: typeof body?.description === 'string' ? body.description.trim() : '',
    cropType: typeof body?.cropType === 'string' ? body.cropType.trim() : '',
    location: typeof body?.location === 'string' ? body.location.trim() : '',
    farmSize: Number(body?.farmSize) || 0,
    fundingTarget: Number(body?.fundingTarget) || 0,
    minimumContribution: Number(body?.minimumContribution) || 0,
    maximumContribution: body?.maximumContribution === undefined || body?.maximumContribution === null || body?.maximumContribution === '' ? undefined : Number(body.maximumContribution) || 0,
    projectDuration: Number(body?.projectDuration) || 0,
    expectedProduction: typeof body?.expectedProduction === 'string' ? body.expectedProduction.trim() : '',
    expectedRevenue: Number(body?.expectedRevenue) || 0,
    projectedInvestorReturn: Number(body?.projectedInvestorReturn) || 0,
    images: Array.isArray(body?.images) ? body.images.filter((item: unknown) => typeof item === 'string' && item.trim()) : [],
    projectPhotos: Array.isArray(body?.projectPhotos) ? body.projectPhotos.filter((item: unknown) => typeof item === 'string' && item.trim()) : [],
  };
}

function calculateProjectInvestorCount(projectId: string) {
  return [...groupProjectCommitments.values()].filter((commitment) => commitment.projectId === projectId && commitment.status === 'COMMITTED').reduce((acc, curr) => {
    const seen = new Set<string>();
    const key = `${curr.projectId}:${curr.investorId}`;
    if (!seen.has(key)) {
      seen.add(key);
      return acc + 1;
    }
    return acc;
  }, 0);
}

app.get('/api/group-projects', (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: 'Sign in to access group projects.' });

  const projects = [...groupProjects.values()].sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime());
  const filtered = account.role === 'farmer'
    ? projects.filter((project) => project.farmerId === account.id)
    : account.role === 'investor'
      ? projects.filter((project) => project.status === 'OPEN' && project.verificationStatus === 'approved')
      : projects;

  const commitments = [...groupProjectCommitments.values()].filter((commitment) => {
    if (account.role === 'farmer') return account.id === groupProjects.get(commitment.projectId)?.farmerId;
    if (account.role === 'investor') return commitment.investorId === account.id;
    return true;
  });

  return res.json({ projects: filtered, commitments });
});

app.post('/api/group-projects', (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: 'Sign in to create a project.' });
  if (account.role !== 'farmer') return res.status(403).json({ error: 'Only farmers can create group projects.' });

  const payload = normaliseProjectPayload(req.body || {});
  if (!payload.farmId || !payload.projectName || !payload.description || !payload.cropType || !payload.location || !payload.farmSize || !payload.fundingTarget || !payload.minimumContribution || !payload.projectDuration || !payload.expectedProduction || !payload.expectedRevenue || !payload.projectedInvestorReturn) {
    return res.status(400).json({ error: 'All project fields are required.' });
  }
  if (payload.fundingTarget < 1000) return res.status(400).json({ error: 'Funding target must be at least $1,000.' });
  if (payload.minimumContribution <= 0) return res.status(400).json({ error: 'Minimum contribution must be greater than zero.' });
  if (payload.maximumContribution && payload.maximumContribution < payload.minimumContribution) return res.status(400).json({ error: 'Maximum contribution cannot be lower than the minimum contribution.' });
  if (payload.maximumContribution && payload.maximumContribution > payload.fundingTarget) return res.status(400).json({ error: 'Maximum contribution cannot exceed the project funding target.' });
  if (payload.projectedInvestorReturn < 5 || payload.projectedInvestorReturn > 60) return res.status(400).json({ error: 'Projected investor return must be between 5% and 60%.' });

  const projectId = `group_project_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const project: GroupProjectRecord = {
    id: projectId,
    farmId: payload.farmId,
    farmerId: account.id,
    farmerName: account.name,
    farmName: payload.farmName || 'My Farm',
    projectName: payload.projectName,
    description: payload.description,
    cropType: payload.cropType,
    location: payload.location,
    farmSize: payload.farmSize,
    fundingTarget: payload.fundingTarget,
    minimumContribution: payload.minimumContribution,
    maximumContribution: payload.maximumContribution || undefined,
    projectDuration: payload.projectDuration,
    expectedProduction: payload.expectedProduction,
    expectedRevenue: payload.expectedRevenue,
    projectedInvestorReturn: payload.projectedInvestorReturn,
    status: 'PENDING_REVIEW',
    amountCommitted: 0,
    numberOfInvestors: 0,
    createdDate: new Date().toISOString().split('T')[0],
    verificationStatus: 'pending',
    images: (payload.images.length ? payload.images : payload.projectPhotos.length ? payload.projectPhotos : [
      'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=1200&auto=format&fit=crop&q=80',
    ]),
    publicFarmerName: account.name,
    publicFarmName: payload.farmName || 'My Farm',
    verificationBadge: 'Pending Verification',
  };

  groupProjects.set(project.id, project);
  return res.status(201).json({ project, message: 'Group project submitted for verification.' });
});

app.get('/api/group-projects/:id', (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: 'Sign in to access this project.' });
  const project = groupProjects.get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const isOwner = project.farmerId === account.id;
  const isAdmin = account.role === 'admin';
  const isInvestor = account.role === 'investor';
  const canViewAsInvestor = isInvestor && project.status === 'OPEN' && project.verificationStatus === 'approved';
  if (!isOwner && !isAdmin && !canViewAsInvestor) return res.status(404).json({ error: 'Project not found.' });
  return res.json({ project });
});

app.post('/api/group-projects/:id/commit', (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: 'Sign in to make an investment commitment.' });
  if (account.role !== 'investor') return res.status(403).json({ error: 'Only investors can commit to group projects.' });

  const project = groupProjects.get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (project.status !== 'OPEN' || project.verificationStatus !== 'approved') return res.status(400).json({ error: 'This project is not open for investment commitments.' });

  const rawAmount = Number(req.body?.amount);
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) return res.status(400).json({ error: 'Contribution amount must be a positive number.' });
  if (rawAmount < project.minimumContribution) return res.status(400).json({ error: `Contribution must be at least $${project.minimumContribution.toLocaleString()}.` });
  if (project.maximumContribution && rawAmount > project.maximumContribution) return res.status(400).json({ error: `Contribution cannot exceed the maximum contribution of $${project.maximumContribution.toLocaleString()}.` });

  const remainingFunding = Math.max(project.fundingTarget - project.amountCommitted, 0);
  if (rawAmount > remainingFunding) return res.status(400).json({ error: 'Contribution exceeds remaining funding.' });

  const duplicate = [...groupProjectCommitments.values()].some((commitment) => commitment.projectId === project.id && commitment.investorId === account.id && commitment.status === 'COMMITTED');
  if (duplicate) return res.status(409).json({ error: 'You already have an active commitment on this project.' });

  const commitmentId = `group_commit_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const commitment: GroupProjectCommitmentRecord = {
    id: commitmentId,
    projectId: project.id,
    investorId: account.id,
    investorName: account.name,
    amount: rawAmount,
    commitmentDate: new Date().toISOString().split('T')[0],
    status: 'COMMITTED',
    projectName: project.projectName,
  };

  groupProjectCommitments.set(commitment.id, commitment);

  const updatedCommitted = project.amountCommitted + rawAmount;
  project.amountCommitted = updatedCommitted;
  project.numberOfInvestors = [...new Set([...groupProjectCommitments.values()].filter((entry) => entry.projectId === project.id).map((entry) => entry.investorId))].length;
  if (updatedCommitted >= project.fundingTarget) {
    project.status = 'FULLY_FUNDED';
  }

  return res.json({ commitment, project, message: 'Investment commitment saved. No money transferred.' });
});

app.post('/api/group-projects/:id/review', (req, res) => {
  const account = requireAdmin(req, res);
  if (!account) return;

  const project = groupProjects.get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const status = req.body?.status;
  if (status !== 'approved' && status !== 'rejected') return res.status(400).json({ error: 'Review status must be approved or rejected.' });

  if (status === 'approved') {
    project.verificationStatus = 'approved';
    project.status = 'OPEN';
    project.verificationBadge = 'Verified Farm';
    project.rejectionReason = undefined;
  } else {
    if (!req.body?.reason || String(req.body.reason).trim().length < 5) {
      return res.status(400).json({ error: 'A rejection reason is required.' });
    }
    project.verificationStatus = 'rejected';
    project.status = 'CANCELLED';
    project.rejectionReason = String(req.body.reason).trim();
    project.verificationBadge = 'Rejected';
  }

  return res.json({ project, message: status === 'approved' ? 'Project approved and opened for funding.' : 'Project rejected.' });
});

// Farmer Profile Storage (in-memory; replace with database in production)
type FarmerProfileData = {
  userId: string;
  farmName: string;
  location: string;
  province: string;
  farmSizeHa: number;
  landTenure: string;
  leaseNumber: string;
  crops: string[];
  fundingRequired: number;
  projectedReturnPercent: number;
  expectedDurationMonths: number;
  purpose: string;
  documents: { name: string; path: string; type: string; uploadedAt: string }[];
  createdAt: string;
  updatedAt: string;
};
const farmerProfiles = new Map<string, FarmerProfileData>();

// Save Farmer Profile
app.post("/api/farmer/profile", (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: "Sign in to save farm details." });
  if (account.role !== "farmer") return res.status(403).json({ error: "Only farmers can save farm details." });

  const { farmName, location, province, farmSizeHa, landTenure, leaseNumber, crops, fundingRequired, projectedReturnPercent, expectedDurationMonths, purpose } = req.body || {};

  if (!farmName?.trim() || !location?.trim() || !province?.trim() || !landTenure?.trim() || farmSizeHa < 1) {
    return res.status(400).json({ error: "Farm name, location, province, land tenure, and farm size are required." });
  }

  const existing = farmerProfiles.get(account.id) || { userId: account.id, documents: [], createdAt: new Date().toISOString() };

  const profile: FarmerProfileData = {
    userId: account.id,
    farmName: farmName.trim(),
    location: location.trim(),
    province: province.trim(),
    farmSizeHa: Number(farmSizeHa),
    landTenure: landTenure.trim(),
    leaseNumber: leaseNumber?.trim() || "",
    crops: Array.isArray(crops) ? crops.filter((c: any) => typeof c === "string" && c.trim()) : [],
    fundingRequired: Number(fundingRequired) || 0,
    projectedReturnPercent: Number(projectedReturnPercent) || 0,
    expectedDurationMonths: Number(expectedDurationMonths) || 0,
    purpose: purpose?.trim() || "",
    documents: existing.documents,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  farmerProfiles.set(account.id, profile);
  return res.json({ profile, message: "Farm details saved successfully." });
});

// DEPRECATED: retained only for legacy local/self-hosted clients. The Mundivo
// web app now uploads to the private Supabase Storage `farmer-documents`
// bucket and records metadata in public.farm_documents. This endpoint uses a
// separate in-memory server session, so it must not be used for new clients.
// It can be retired after confirming no external consumer or un-migrated files
// remain under uploads/documents.
app.post("/api/farmer/document", upload.single("document"), (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: "Sign in to upload documents." });
  if (account.role !== "farmer") return res.status(403).json({ error: "Only farmers can upload documents." });

  if (!req.file) return res.status(400).json({ error: "No file uploaded." });

  const { documentType } = req.body || {};
  if (!documentType?.trim()) return res.status(400).json({ error: "Document type is required." });

  const profile = farmerProfiles.get(account.id);
  if (!profile) return res.status(400).json({ error: "Farm details must be saved before uploading documents." });

  const docRecord = {
    name: req.file.originalname,
    path: `/uploads/documents/${req.file.filename}`,
    type: documentType.trim(),
    uploadedAt: new Date().toISOString(),
  };

  profile.documents.push(docRecord);
  profile.updatedAt = new Date().toISOString();
  farmerProfiles.set(account.id, profile);

  return res.json({ document: docRecord, profile, message: "Document uploaded successfully." });
});

// Fetch Farmer Profile
app.get("/api/farmer/profile", (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: "Sign in to view farm details." });

  const profile = farmerProfiles.get(account.id);
  if (!profile) return res.status(404).json({ error: "Farm profile not found." });

  return res.json({ profile });
});

// Serve uploaded documents (private: only farmer can access their own)
app.get("/uploads/documents/:filename", (req, res) => {
  const account = getSessionUser(req);
  if (!account) return res.status(401).json({ error: "Sign in to access documents." });

  const filePath = path.join(uploadsDir, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File not found." });

  // Ensure the file belongs to this farmer by checking if it's in their profile
  const profile = farmerProfiles.get(account.id);
  const fileExists = profile?.documents?.some((doc: any) => doc.path === `/uploads/documents/${req.params.filename}`);
  if (!fileExists) return res.status(403).json({ error: "Access denied." });

  res.download(filePath);
});

// Lazy initialize Gemini client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "" || apiKey === "dummy-key") {
    return null;
  }
  if (!genAIClient) {
    try {
      genAIClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    } catch (err) {
      console.warn("[Farm AI] Gemini client initialization error:", err);
      return null;
    }
  }
  return genAIClient;
}

// Server-side Supabase client used to validate access tokens on local routes.
// Uses the anon/publishable key; getUser verifies the JWT against Supabase Auth.
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabaseServer = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } })
  : null;

/**
 * Validate a Supabase access token from the Authorization header and map the
 * authenticated user to the local Account shape. Returns null when the token is
 * missing, invalid, or Supabase is not configured. Never trusts a user ID
 * supplied by the frontend.
 */
async function getSupabaseUserFromRequest(req: express.Request): Promise<Account | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ') || !supabaseServer) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const { data: { user }, error } = await supabaseServer.auth.getUser(token);
    if (error || !user) return null;

    // Resolve the user's role from the profiles table (RLS permits self-read).
    let role: AccountRole = 'farmer';
    try {
      const { data: profile } = await supabaseServer
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      const profileRole = profile?.role as string | undefined;
      if (profileRole === 'admin' || profileRole === 'investor' || profileRole === 'farmer') {
        role = profileRole;
      }
    } catch {
      // Profile lookup is best-effort; default to farmer.
    }

    return {
      id: user.id,
      name: String(
        (user.user_metadata as Record<string, unknown> | undefined)?.full_name
          || (user.user_metadata as Record<string, unknown> | undefined)?.name
          || user.email
          || 'User',
      ),
      email: user.email ?? '',
      role,
      passwordHash: '',
      createdAt: user.created_at ?? new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isKeyConfigured = !!apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "";
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "Mundivo API",
    geminiAvailable: isKeyConfigured,
  });
});

// Farm AI Chat Endpoint
app.post("/api/ai/chat", async (req, res) => {
  // Preserve existing Express session authentication.
  let account = getSessionUser(req);
  // Additionally recognise a Supabase-authenticated user via a validated
  // Bearer access token. Never trust a user ID supplied by the frontend.
  if (!account) {
    account = await getSupabaseUserFromRequest(req);
  }
  if (!account) return res.status(401).json({ error: "Sign in to use Mundi." });
  const { message = "", conversationHistory = [], imageBase64, imageMimeType } = req.body || {};

  if (typeof message !== "string" || message.length > 4000 || (imageBase64 && (typeof imageBase64 !== "string" || imageBase64.length > 12_000_000))) {
    return res.status(400).json({ error: "Message or image is outside the allowed size." });
  }
  if (imageMimeType && !["image/jpeg", "image/png", "image/webp"].includes(imageMimeType)) {
    return res.status(400).json({ error: "Use a JPEG, PNG, or WebP image." });
  }
  if (!message.trim() && !imageBase64) {
    return res.status(400).json({ error: "Message or image is required" });
  }

  const ai = getGenAI();

  // If Gemini client is unavailable or not configured, immediately use the local agronomy engine
  if (!ai) {
    const fallbackResponse = generateLocalAgriculturalResponse(message, { farmerName: account.name, role: account.role, location: "Zimbabwe" });
    return res.json({
      reply: fallbackResponse,
      source: "mundivo-agronomy-engine",
    });
  }

  try {
    const systemInstruction = `You are Farm AI, the premier intelligent agricultural advisor and agronomy specialist for Mundivo.
You specialize in African and specifically Zimbabwean agricultural contexts, agro-ecological Natural Regions (I through V), soil types (red clays, sandy loams, black turf), local crops (maize, soybeans, sorghum, wheat, tobacco, groundnuts, vegetables, macadamia, citrus), livestock (cattle/Boran/Mashona/Brahman, Boer goats, broiler/layer poultry, pigs), pest control (fall armyworm, bollworms, aphids, tick-borne diseases like Theileriosis/January disease), irrigation systems (drip, pivot, solar borehole), and farm agribusiness financial planning.

Guidelines for your responses:
1. Provide practical, clear, structured, and easy-to-read agricultural advice with bullet points and bold key terms.
2. Tailor recommendations to realistic Zimbabwean/African weather seasons (Summer rainy season Oct-Apr, Winter cropping May-Aug, dry season).
3. If the user presents vague crop or livestock symptoms (e.g., "leaves are yellow", "chickens look lethargic"), offer the most likely causes (nitrogen deficiency vs overwatering vs root rot), ask clarifying diagnostic questions, and outline immediate practical steps.
4. Avoid claiming certainty on complex plant pathology without lab tests; include a brief cautionary note recommending confirmation from local Agritex extension officers or certified agronomists when high-value chemicals or severe infections are involved.
5. Provide actionable advice for sustainable, climate-smart farming, soil health improvement, composting, and water conservation.
6. When asked about farm budgets, pricing, or margins, provide realistic estimates in USD / regional currency with cost breakdown assumptions.`;

    let contents: any[] = [];

    // Add prior history if provided (convert format)
    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      for (const item of conversationHistory.slice(-6)) {
        if (item.text) {
          contents.push({
            role: item.sender === "user" ? "user" : "model",
            parts: [{ text: item.text }],
          });
        }
      }
    }

    // Add current user prompt
    const currentParts: any[] = [];
    if (imageBase64) {
      currentParts.push({
        inlineData: {
          mimeType: imageMimeType || "image/jpeg",
          data: imageBase64.replace(/^data:image\/\w+;base64,/, ""),
        },
      });
    }
    if (message) {
      currentParts.push({
        text: `[Farmer Context: Location: Zimbabwe, Role: ${account.role}, Name: ${account.name}]\n\nUser Question: ${message}`,
      });
    }

    contents.push({
      role: "user",
      parts: currentParts,
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: contents.length === 1 ? contents[0].parts : contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const replyText = response.text || "I have analyzed your agricultural inquiry. Please provide additional details regarding your soil type or irrigation setup for more tailored guidance.";

    return res.json({
      reply: replyText,
      source: "gemini-3.7-flash",
    });
  } catch (error: any) {
    // Graceful fallback without throwing unhandled exceptions
    console.warn("[Farm AI Notice] Falling back to Agronomy Engine due to:", error?.status || error?.message || "API condition");
    const fallbackResponse = generateLocalAgriculturalResponse(message, { farmerName: account.name, role: account.role, location: "Zimbabwe" });
    return res.json({
      reply: fallbackResponse,
      source: "fallback-agronomy-advisor",
      note: "Served via Mundivo Agricultural Advisory Engine.",
    });
  }
});

// Helper for local agronomy fallback
function generateLocalAgriculturalResponse(query: string, context?: any): string {
  const q = (query || "").toLowerCase();
  
  if (q.includes("yellow") || q.includes("leaf") || q.includes("leaves") || q.includes("chlorosis")) {
    return `### 🌾 Diagnosis for Yellowing Leaves in Crops (e.g. Maize / Veggies)

Yellowing leaves (chlorosis) in Zimbabwean and African farming environments typically point to one of the following root causes:

1. **Nitrogen (N) Deficiency (Most Common):**
   - **Symptom:** Yellowing starts at the tip of older, lower leaves and moves up the midrib in a characteristic 'V' shape.
   - **Action:** Top-dress with Ammonium Nitrate (AN 34.5% N) or Urea. If soil is dry, ensure irrigation or apply before light rain. Organic alternative: Well-aerated compost tea or kraal manure extract.

2. **Waterlogging & Root Suffocation:**
   - **Symptom:** General uniform yellowing across the entire plant following heavy downpours or in heavy red clay soils with poor drainage.
   - **Action:** Improve furrows, break hardpan, and allow root zone aeration.

3. **Soil Acidity (Low pH < 5.2):**
   - **Symptom:** Plant is stunted; phosphorus and nitrogen uptake is locked even if fertilizer was applied.
   - **Action:** Apply Agricultural Lime or Dolomitic Lime based on an Agritex or laboratory soil test.

4. **Maize Streak Virus (MSV) or Leaf Blight:**
   - **Symptom:** Discontinuous chlorotic streaks along the leaf veins transmitted by leafhoppers (*Cicadulina mbila*).
   - **Action:** Rogue infected seedlings early; spray systemic insecticide for leafhoppers if infestation is high.

*Tip: For exact diagnosis, inspect under the leaf for pests and check soil moisture at 15cm depth.*`;
  }

  if (q.includes("cattle") || q.includes("cow") || q.includes("tick") || q.includes("january disease") || q.includes("theileriosis") || q.includes("livestock")) {
    return `### 🐂 Cattle Herd Health & Tick-Borne Disease Control

Preventing cattle mortality, specifically **Theileriosis (January Disease)** and Redwater, is critical across Zimbabwean rangelands:

1. **Strict 5-5-4 Dipping Protocol:**
   - Dip every 5 days, 5 days, then 4 days in high-risk rainy summer months (Nov–April) using registered acaricides (e.g., Triatix, Decatix, or Amitraz-based dips).
   - Supplement plunge dipping with **tick grease** applied in the ears, under the tail, and between the hooves where brown ear ticks (*Rhipicephalus appendiculatus*) congregate.

2. **Early Treatment of Theileriosis:**
   - **Symptoms:** Swollen lymph nodes (prescapular/parotid), high fever (>40°C), respiratory distress with frothing at the mouth, anemia, and weakness.
   - **Action:** Administer Buparvaquone (e.g., Buparvex / Butalex) combined with long-acting Oxytetracycline (OTC 20% or 30%) in the early stage. Contact Veterinary Services immediately.

3. **Dry Season Licking & Protein Supplementation:**
   - From May to October, natural veld protein drops below 4%. Provide High-Protein Winter Licks (containing Urea, Cottonseed cake, and Molasses) to prevent condition loss.`;
  }

  if (q.includes("soil") || q.includes("ph") || q.includes("fertilizer") || q.includes("improve") || q.includes("lime")) {
    return `### 🌱 Comprehensive Soil Health & Fertility Protocol

Improving African soils (specifically sandy soils and degraded loam) requires a balanced approach:

- **Organic Matter Boosting:** Incorporate 5–10 tonnes/hectare of decomposed cattle kraal manure, goat manure, or crop residue compost before disk harrowing. This dramatically improves cation exchange capacity (CEC) and moisture retention.
- **pH Correction:** Most sub-Saharan soils are slightly acidic (pH 4.5–5.5). Apply **Dolomitic Lime** (supplies both Calcium and Magnesium) at 500kg to 1.5 tonnes/ha 4–6 weeks prior to planting.
- **Basal Fertilizer:** Use Compound D (7:14:7) or Compound C (6:17:15) banded at planting (5cm to the side and 5cm below the seed) to stimulate vigorous seedling root establishment.
- **Crop Rotation:** Rotate cereals (maize/wheat) with legumes (soybeans, cowpeas, groundnuts, sugar beans) to naturally fix atmospheric nitrogen and break nematode cycles.`;
  }

  if (q.includes("poultry") || q.includes("chicken") || q.includes("broiler") || q.includes("layer") || q.includes("gumboro")) {
    return `### 🐔 Profitable Poultry Management Guide (500–1000 Birds)

1. **Brooding Phase (Days 1–14):**
   - Maintain temperature at 32°C–34°C using charcoal heaters, gas brooders, or infra-red lamps.
   - Supply Broiler Starter Crumbs with 20–22% crude protein and fresh water supplemented with stress pack / electrolytes.
2. **Biosecurity & Vaccination Schedule:**
   - **Day 1:** Newcastle Disease + Infectious Bronchitis (spray/eye drop at hatchery).
   - **Day 10:** Gumboro (Infectious Bursal Disease) in drinking water.
   - **Day 18:** Gumboro Booster.
   - **Day 24:** Newcastle LaSota strain booster.
3. **Feed Conversion Ratio (FCR) Target:**
   - Aim for an FCR of 1.55–1.65 (consuming ~3.2kg feed to produce a 2.0kg live bird at 35–40 days).
4. **Market & Economics:**
   - Dressed whole bird wholesale in Zimbabwe averages $3.80–$4.50/bird. Net profit margin target: $0.80–$1.20 per bird after feed and mortality (~3%).`;
  }

  if (q.includes("armyworm") || q.includes("pest") || q.includes("aphid") || q.includes("spray") || q.includes("insecticide")) {
    return `### 🐛 Effective Pest Management (Fall Armyworm & Aphids)

- **Fall Armyworm (*Spodoptera frugiperda*):**
  - **Scouting:** Check the funnel of young maize plants twice weekly for window pane feeding signs and frass (sawdust-like droppings).
  - **Chemical Controls:** Spray early morning or late dusk when larvae are active using Emamectin Benzoate, Chlorantraniliprole (Coragen), or Spinetoram (Radiant). Direct the nozzle straight into the maize whorl.
  - **Biological / Traditional:** Application of fine wood ash or sand with chili powder directly into whorls has proven effective for smallholders.

- **Aphids & Red Spider Mites:**
  - Spray Imidacloprid, Acetamiprid, or Neem oil extract early in the infestation before leaf curling occurs.`;
  }

  if (q.includes("pfumvudza") || q.includes("intwasa") || q.includes("conservation") || q.includes("basin")) {
    return `### 🌾 Pfumvudza / Intwasa Climate-Smart Production Model

The Pfumvudza model guarantees high yields (up to 1 tonne maize per 39m x 16m standard plot) using precision conservation agriculture:

1. **Plot Dimensions:** Standard plot size is 39m x 16m (0.0624 ha) with 52 rows and 28 planting basins per row (total 1,456 basins).
2. **Basin Digging:** 15cm length x 15cm width x 15cm depth. Row spacing is 75cm; basin spacing within rows is 60cm.
3. **Fertility Placement:** Place 1 handful (approx. 50g) of compost or cured manure + 1 bottle cap (approx. 5g) of Compound D fertilizer into each basin, covered with a thin layer of soil before planting.
4. **Mulching:** Cover the entire inter-row area with dry grass mulch to retain 100% of rainwater and prevent weed germination.`;
  }

  if (q.includes("irrigation") || q.includes("drip") || q.includes("borehole") || q.includes("solar") || q.includes("water")) {
    return `### 💧 Solar Borehole & Drip Irrigation Sizing Guide

For 1 to 5 hectares of commercial horticulture or orchards:

1. **Water Requirement:**
   - Vegetables (tomatoes, cabbage, onions) require approx. 30,000–50,000 liters/hectare/day during peak summer heat.
2. **Solar Pumping Setup:**
   - **Borehole Yield:** Minimum 3m³/hr for 1 hectare; 8–15m³/hr for 3–5 hectares.
   - **Solar Array:** 3.0kW to 5.5kW solar array with a high-efficiency brushless DC helical rotor submersible pump.
   - **Elevated Storage:** 10,000L to 20,000L tank on a 6-meter steel stand allows gravity feeding (1.0 bar) for drip irrigation without extra booster electricity.
3. **Drip Advantage:**
   - Saves 60% more water than overhead sprinklers and cuts foliar fungal diseases by keeping leaves dry.`;
  }

  if (q.includes("maize") || q.includes("corn") || q.includes("seed") || q.includes("yield")) {
    return `### 🌽 High-Yield Maize Agronomy Protocol (Target: 8–12 MT/Ha)

1. **Seed Variety Selection by Agro-Ecological Region:**
   - **Regions I & II (High Rainfall > 800mm):** SC719, SC727, PAN 53, or Pioneer 30Y73 (Long season, 140–150 days).
   - **Region III (Medium Rainfall 650–800mm):** SC608, SC649, Seed Co Tsoko (Medium season).
   - **Regions IV & V (Low Rainfall < 600mm):** SC419, SC529, or early maturing drought hybrids.

2. **Fertilizer Program (per Hectare):**
   - **Basal:** 350–400kg Compound D (7:14:7) at planting.
   - **1st Top Dressing (4 weeks post-emergence / knee-high):** 200kg Ammonium Nitrate (AN).
   - **2nd Top Dressing (8 weeks / tasseling):** 150–200kg Ammonium Nitrate (AN) or Urea.

3. **Plant Population:** 44,000 to 55,000 plants/ha (spaced 90cm between rows and 20–25cm within rows).`;
  }

  return `### 🌾 Mundi Agricultural Advisory

Thank you for your inquiry on **${query}**.

Here are core agricultural best practices tailored for productive farming in Zimbabwe and Southern Africa:

1. **Agronomic Alignment:** Match your planting dates strictly to your agro-ecological rainfall zone (Regions I & II receive 750-1000mm+; Regions III, IV & V require drought-tolerant hybrid seeds like SC419/SC529, sorghum, or pearl millet).
2. **Moisture Conservation:** Utilize conservation agriculture principles (*Pfumvudza / Intwasa*)—minimum soil disturbance, permanent organic mulch, and precision basin planting.
3. **Market Alignment:** Before planting high-value horticulture (tomatoes, butternuts, onions, cabbages), verify market demand at major wholesale depots (e.g., Mbare Musika in Harare, Renkini in Bulawayo) to avoid peak glut periods.
4. **Agri-Financing & Records:** Maintain strict operational records of seed, chemical, diesel, and labor inputs to accurately calculate your Cost of Production per hectare or per unit.

*Please feel free to ask for specific calculations, disease diagnoses, livestock health protocols, or investment budgets!*`;
}

// Start Server and attach Vite in dev mode
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist", "web");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mundivo Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
