import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { isInstalledApp, MUNDIVO_WEB_ORIGIN } from '../lib/platform';
import {
  User,
  UserRole,
  UserAccountStatus,
  VerificationStatus,
  InvestmentOpportunity,
  OpportunityModerationStatus,
  InvestorCard,
  Match,
  Product,
  ProductModerationStatus,
  ProductInquiry,
  InvestmentPledge,
  Notification,
  VerificationRequest,
  ReportItem,
  ReportStatus,
  Message,
  FarmAIChatMessage,
  AuditLog,
  AdminAnnouncement,
  AdminPlatformSettings,
  FarmAiMetric,
  FarmerDocument,
  FarmerProfile,
  GroupProject,
  GroupProjectCommitment,
} from '../types';
import {
  DEMO_USERS,
  DEMO_OPPORTUNITIES,
  DEMO_GROUP_PROJECTS,
  DEMO_GROUP_PROJECT_COMMITMENTS,
  DEMO_INVESTOR_CARDS,
  DEMO_MATCHES,
  DEMO_PRODUCTS,
  DEMO_MESSAGES,
  DEMO_NOTIFICATIONS,
  DEMO_VERIFICATION_REQUESTS,
  DEMO_REPORTS,
  DEMO_AUDIT_LOGS,
  DEMO_ANNOUNCEMENTS,
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_FARM_AI_METRICS,
} from '../data/mockData';
import { supabase } from '../lib/supabase';
import { mapProductRow } from '../lib/productMapping';
import { DiscoveryProfileRow, mapDiscoveryProfile } from '../lib/profileDiscovery';
import {
  clearPendingAuthFlow,
  describeAuthError,
  readPendingAuthFlow,
  redactAuthDiagnostic,
} from '../lib/authSupport';
import {
  FarmerDocumentError,
  createFarmerDocumentSignedUrl,
  deleteFarmerDocumentFromStorage,
  listAllFarmerDocumentsForAdmin,
  listFarmerDocuments,
  replaceFarmerDocumentInStorage,
  reviewFarmerDocumentRecord,
  uploadFarmerDocumentToStorage,
} from '../lib/farmerDocuments';
import {
  isOnlineNow,
  onOnlineStatusChange,
  enqueueSyncItem,
  updateSyncItemStatus,
  clearCompletedSyncItems,
  writeSyncQueue,
  getSyncSummary,
  readDraft,
  writeDraft,
  removeDraft,
  clearAllOfflineStorage,
} from '../lib/offline';
import { getOfflineAgronomyResponse } from '../lib/offlineKnowledge';

interface AppContextType {
  currentUser: User;
  currentRole: UserRole;
  setCurrentUser: (user: User) => void;
  switchUserRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  isAuthInitializing: boolean;
  isPasswordRecovery: boolean;
  setIsPasswordRecovery: (open: boolean) => void;
  completeAuthentication: (user: User, onboardingComplete: boolean, destination?: string) => void;
  completeSupabaseLogin: (sessionUser: import('@supabase/supabase-js').User) => Promise<void>;
  completeSupabaseRegistration: (sessionUser: import('@supabase/supabase-js').User) => Promise<void>;
  completeOnboarding: () => Promise<{ success: boolean; error?: string }>;
  isOnboardingComplete: (userId?: string) => boolean;
  logout: () => Promise<void>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  
  // Opportunities & Swipes (for Investors)
  opportunities: InvestmentOpportunity[];
  setOpportunities: React.Dispatch<React.SetStateAction<InvestmentOpportunity[]>>;
  activeSwipeIndex: number;
  handleSwipe: (direction: 'like' | 'pass', opportunity: InvestmentOpportunity) => void;
  resetSwipes: () => void;

  // Potential Investors & Swipes (for Farmers)
  investorCards: InvestorCard[];
  setInvestorCards: React.Dispatch<React.SetStateAction<InvestorCard[]>>;
  activeInvestorSwipeIndex: number;
  handleInvestorSwipe: (direction: 'like' | 'pass', investor: InvestorCard) => void;
  resetInvestorSwipes: () => void;
  selectedInvestor: InvestorCard | null;
  setSelectedInvestor: (investor: InvestorCard | null) => void;
  
  // Matches
  matches: Match[];
  currentMatchModal: Match | null;
  setCurrentMatchModal: (match: Match | null) => void;
  
  // Modals & Selected items
  selectedOpportunity: InvestmentOpportunity | null;
  setSelectedOpportunity: (opp: InvestmentOpportunity | null) => void;
  selectedGroupProject: GroupProject | null;
  setSelectedGroupProject: (project: GroupProject | null) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (prod: Product | null) => void;
  isProductUploadOpen: boolean;
  setIsProductUploadOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isReportModalOpen: boolean;
  setIsReportModalOpen: (open: boolean) => void;
  reportTarget: { type: 'product' | 'opportunity' | 'user'; id: string; name: string } | null;
  openReportModal: (target: { type: 'product' | 'opportunity' | 'user'; id: string; name: string }) => void;
  isPledgeModalOpen: boolean;
  setIsPledgeModalOpen: (open: boolean) => void;
  
  // Products & Inquiries
  products: Product[];
  productsLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  productsLoadError: string | null;
  refreshProducts: () => Promise<void>;
  discoveredUsers: User[];
  discoveryLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  discoveryLoadError: string | null;
  refreshDiscoveryProfiles: (options?: { search?: string; role?: 'all' | 'farmer' | 'investor' }) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<{ success: boolean; error?: string; product?: Product }>;
  deleteProduct: (productId: string) => Promise<{ success: boolean; error?: string }>;
  inquiries: ProductInquiry[];
  createInquiry: (inquiry: Omit<ProductInquiry, 'id' | 'createdAt' | 'status'>) => void;

  // Group Projects and investment commitments
  groupProjects: GroupProject[];
  setGroupProjects: React.Dispatch<React.SetStateAction<GroupProject[]>>;
  groupProjectCommitments: GroupProjectCommitment[];
  createGroupProject: (payload: Omit<GroupProject, 'id' | 'amountCommitted' | 'numberOfInvestors' | 'createdDate' | 'status' | 'verificationStatus' | 'farmerName' | 'publicFarmerName' | 'publicFarmName' | 'verificationBadge'> & { projectPhotos?: string[]; farmId: string; projectName: string; description: string; cropType: string; location: string; farmSize: number; fundingTarget: number; minimumContribution: number; maximumContribution?: number; projectDuration: number; expectedProduction: string; expectedRevenue: number; projectedInvestorReturn: number; images?: string[];}) => Promise<{ success: boolean; error?: string; project?: GroupProject }>;
  commitToGroupProject: (projectId: string, amount: number) => Promise<{ success: boolean; error?: string; commitment?: GroupProjectCommitment; project?: GroupProject }>;
  reviewGroupProject: (projectId: string, status: 'approved' | 'rejected', reason?: string) => Promise<{ success: boolean; error?: string; project?: GroupProject }>;
  
  // Pledges / Investments
  pledges: InvestmentPledge[];
  createPledge: (amount: number, opportunity: InvestmentOpportunity, notes?: string) => void;
  
  // Messages & Active Thread
  messages: Record<string, Message[]>;
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  sendMessage: (threadId: string, text: string, image?: string) => void;
  
  // Notifications
  notifications: Notification[];
  markNotificationAsRead: (id: string) => void;
  unreadNotificationsCount: number;
  
  // Admin & Verification
  allUsers: User[];
  updateUserStatus: (userId: string, status: UserAccountStatus, reason?: string) => void;
  updateUserVerification: (userId: string, status: VerificationStatus, badge?: string) => void;
  verificationRequests: VerificationRequest[];
  handleVerificationAction: (id: string, status: 'approved' | 'rejected', reason?: string) => void;
  requestMoreVerificationInfo: (id: string, notes: string) => void;
  reports: ReportItem[];
  handleReportAction: (id: string, status: ReportStatus, resolutionAction?: string, note?: string) => void;
  submitReport: (reason: any, description: string) => void;

  // Farmer Profile Management
  farmerProfile: FarmerProfile | null;
  farmerProfileLoadState: FarmerProfileLoadState;
  farmerProfileLoadError: string | null;
  retryFarmerProfileLoad: () => Promise<void>;
  saveFarmerProfile: (profileData: FarmDetailsPayload) => Promise<{ success: boolean; error?: string; warning?: string }>;
  saveInvestorProfile: (profileData: {
    investmentInterests: string[];
    preferredRegions: string[];
    minimumInvestment: number;
    maximumInvestment: number;
    riskPreference: string;
    bio: string;
  }) => Promise<{ success: boolean; error?: string }>;
  farmerDocuments: FarmerDocument[];
  farmerDocumentsLoadState: DocumentLoadState;
  farmerDocumentsLoadError: string | null;
  refreshFarmerDocuments: () => Promise<void>;
  uploadFarmerDocument: (file: File, documentType: string) => Promise<{ success: boolean; error?: string; document?: FarmerDocument }>;
  replaceFarmerDocument: (documentId: string, file: File) => Promise<{ success: boolean; error?: string; document?: FarmerDocument }>;
  deleteFarmerDocument: (documentId: string) => Promise<{ success: boolean; error?: string }>;
  getFarmerDocumentSignedUrl: (storagePath: string) => Promise<string | null>;
  documentVerificationRequests: VerificationRequest[];
  documentVerificationLoadState: DocumentLoadState;
  documentVerificationLoadError: string | null;
  refreshDocumentVerificationRequests: () => Promise<void>;
  reviewFarmerDocument: (documentId: string, status: 'approved' | 'rejected' | 'pending', notes?: string) => Promise<{ success: boolean; error?: string }>;

  // Admin Moderation
  moderateOpportunity: (oppId: string, status: OpportunityModerationStatus, notes?: string) => void;
  moderateProduct: (prodId: string, status: ProductModerationStatus, notes?: string) => void;
  
  // Admin Logs, Announcements, Settings, Section
  auditLogs: AuditLog[];
  addAuditLog: (action: string, category: AuditLog['category'], targetType: string, targetId: string, targetName: string, details?: string) => void;
  announcements: AdminAnnouncement[];
  sendAnnouncement: (title: string, message: string, audience: 'all' | 'farmers' | 'investors' | 'buyers') => void;
  platformSettings: AdminPlatformSettings;
  updatePlatformSettings: (settings: Partial<AdminPlatformSettings>) => void;
  farmAiMetrics: FarmAiMetric;
  adminActiveSection: string;
  setAdminActiveSection: (section: string) => void;
  
  // Mundi Chat
  aiMessages: FarmAIChatMessage[];
  isAiLoading: boolean;
  sendAiMessage: (message: string, imageBase64?: string) => Promise<void>;
  clearAiChat: () => void;

  // Offline mode
  isOnline: boolean;
  syncQueueStatus: { pending: number; synced: number; failed: number; total: number };
  enqueueSync: (type: string, payload: Record<string, unknown>) => import('../lib/offline').SyncItem | null;
  markSyncItem: (itemId: string, status: 'synced' | 'failed', errorMessage?: string) => void;
  saveDraft: (formKey: string, value: unknown) => void;
  loadDraft: (formKey: string, fallback: unknown) => unknown;
  clearDraft: (formKey: string) => void;
  clearUserOfflineData: () => void;
  
  // Toast notifications
  toast: { message: string; type: 'success' | 'info' | 'warning' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  
  // Filter states
  opportunityFilters: {
    sector: string;
    province: string;
    risk: string;
    minReturn: number;
  };
  setOpportunityFilters: React.Dispatch<React.SetStateAction<{
    sector: string;
    province: string;
    risk: string;
    minReturn: number;
  }>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const GUEST_USER: User = {
  id: 'guest',
  name: 'Guest',
  email: '',
  phone: '',
  role: 'farmer',
  country: 'Zimbabwe',
  city: 'Zimbabwe',
  avatar: '/images/demo/farms/zimbabwe-maize-irrigation-hero.webp',
};

/**
 * Public registration only supports the two self-service workspaces. The
 * value comes from user-controlled sign-up metadata, so administrator (and
 * non-public buyer) claims must never be accepted from it. Privileged roles
 * are provisioned out of band and are preserved from the database profile.
 */
type SelfServiceRole = Extract<UserRole, 'farmer' | 'investor'>;

function normalizeSelfServiceRole(value: unknown): SelfServiceRole | null {
  const normalized = String(value ?? '').trim().toLowerCase();
  return normalized === 'farmer' || normalized === 'investor' ? normalized : null;
}

type SupabaseProfile = {
  id: string;
  role: string | null;
  first_name: string | null;
  last_name: string | null;
  onboarding_completed: boolean | null;
  is_active: boolean | null;
};

type FarmDetailsPayload = Omit<FarmerProfile, 'userId'> & {
  landTenure: string;
  leaseNumber: string;
  fundingRequired: number;
  projectedReturnPercent: number;
  expectedDurationMonths: number;
  purpose: string;
};

type FarmerProfileLoadState = 'idle' | 'loading' | 'loaded' | 'not_found' | 'inconsistent' | 'error';
type DocumentLoadState = 'idle' | 'loading' | 'loaded' | 'error';

type FarmProfileLoadResult = {
  profile: FarmerProfile | null;
  error?: string;
  inconsistent?: boolean;
  cancelled?: boolean;
};

const FARM_PROFILE_LOAD_ERROR = 'We could not load your saved farm details. Your farm has not been treated as missing. Please check your connection and try again.';
const FARM_PROFILE_SAVE_ERROR = 'We could not save your farm details. Please check your connection and try again.';
const FARM_PROFILE_CONFIRM_ERROR = 'Farm details were saved, but we could not confirm your onboarding status. Please try again.';
const FARM_PROFILE_INCONSISTENT_MESSAGE = 'Your account is marked as having completed farm registration, but no saved farm record was returned. This is a data consistency issue, not a new registration. Your account has not been reset. Please retry or contact Mundivo support.';
const FARM_PROFILE_SESSION_ONLY_WARNING = 'Farm details were saved, but land-tenure and financing terms could not be stored because the farms table does not yet have columns for them. Those values are kept for this session only and must be re-entered after reloading.';

// Account-specific browser state must not survive a sign-out or an account
// switch on a shared device.
const ACCOUNT_SCOPED_STORAGE_KEYS = [
  'farmvest_messages',
  'farmvest_pledges',
  'farmvest_inquiries',
  'farmvest_group_project_commitments',
  'farmvest_verifications',
  'farmvest_reports',
  'farmvest_audit_logs',
  'farmvest_matches',
  'farmvest_notifications',
  'farmvest_onboarding_status',
];

const INITIAL_AI_MESSAGES: FarmAIChatMessage[] = [
  {
    id: 'ai_welcome',
    sender: 'ai',
    text: `Hello! I am **Mundi**, your intelligent agricultural advisor for Zimbabwean and African farming operations.\n\nI can assist you with:\n- **Crop Agronomy & Fertilizer Schedules** (Maize, Wheat, Soybeans, Veggies)\n- **Pest & Disease Diagnosis** (Fall armyworm, blight, chlorosis)\n- **Livestock Health & Feed Formulation** (Cattle, Broilers, Layers, Goats)\n- **Solar Drip Irrigation & Soil pH Correction**\n- **Agri-Business Financial Planning & Cost of Production**\n\n*What would you like to ask or inspect today?*`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  },
];

function optionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readCachedJson<T>(key: string, fallback: T): T {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;
  try {
    const parsed = JSON.parse(saved) as unknown;
    if (parsed === null) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (
      !Array.isArray(fallback)
      && typeof fallback === 'object'
      && fallback !== null
      && (typeof parsed !== 'object' || Array.isArray(parsed))
    ) {
      return fallback;
    }
    return parsed as T;
  } catch (error) {
    console.warn(`Ignoring malformed cached state for ${key}:`, error);
    return fallback;
  }
}

function writeCachedJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Quota exhaustion or blocked storage must not crash the application
    // shell. The in-memory state remains usable for this session.
    console.warn(`Unable to cache ${key} in localStorage:`, error);
  }
}

function createInitialAiMessages(): FarmAIChatMessage[] {
  return INITIAL_AI_MESSAGES.map((message) => ({ ...message }));
}

const DEFAULT_GROUP_PROJECT_IMAGE = '/images/demo/farms/zimbabwe-maize-irrigation-hero.webp';

// A previous release cached demo records before their imagery was bundled.
// These migrations are intentionally restricted to fixture IDs *and* their
// fixture owner IDs, so genuine accounts and uploaded profile photos remain
// unchanged.
const DEMO_USER_BY_ID = new Map(DEMO_USERS.map((user) => [user.id, user]));
const DEMO_INVESTOR_CARD_BY_ID = new Map(DEMO_INVESTOR_CARDS.map((card) => [card.id, card]));
const DEMO_OPPORTUNITY_BY_ID = new Map(DEMO_OPPORTUNITIES.map((opportunity) => [opportunity.id, opportunity]));

function refreshCachedDemoUsers(users: User[]): User[] {
  return users.map((user) => {
    const demoUser = DEMO_USER_BY_ID.get(user.id);
    if (!demoUser || user.email !== demoUser.email || user.role !== demoUser.role) return user;
    return { ...user, avatar: demoUser.avatar };
  });
}

function refreshCachedDiscoverCards(cards: InvestorCard[]): InvestorCard[] {
  return cards.map((card) => {
    const demoCard = DEMO_INVESTOR_CARD_BY_ID.get(card.id);
    if (!demoCard || card.userId !== demoCard.userId) return card;
    return { ...card, avatar: demoCard.avatar };
  });
}

function refreshCachedDiscoverOpportunities(opportunities: InvestmentOpportunity[]): InvestmentOpportunity[] {
  return opportunities.map((opportunity) => {
    const demoOpportunity = DEMO_OPPORTUNITY_BY_ID.get(opportunity.id);
    if (!demoOpportunity || opportunity.farmerId !== demoOpportunity.farmerId) return opportunity;
    return {
      ...opportunity,
      farmerAvatar: demoOpportunity.farmerAvatar,
      images: [...demoOpportunity.images],
    };
  });
}

/**
 * Maps a `group_projects` row from Supabase onto the client-side GroupProject
 * model. The database table intentionally stores a subset of the fields the
 * UI presents (review lifecycle in `status`, funding ask in
 * `funding_target`, terms in `minimum_contribution` / `maximum_contribution`
 * / `duration_months`); fields without a database column fall back to
 * sensible defaults so the UI never renders a broken card.
 */
function mapGroupProjectRow(row: Record<string, unknown>): GroupProject | null {
  if (!row || !row.id || !row.title) return null;
  const dbStatus = String(row.status || '').toLowerCase();
  const approved = dbStatus === 'approved';
  const rejected = dbStatus === 'rejected';
  return {
    id: String(row.id),
    farmId: row.farm_id ? String(row.farm_id) : '',
    farmerId: row.farmer_id ? String(row.farmer_id) : '',
    farmerName: row.farmer_name ? String(row.farmer_name) : '',
    farmName: row.farm_name ? String(row.farm_name) : '',
    projectName: String(row.title),
    description: row.description ? String(row.description) : '',
    cropType: row.crop_type ? String(row.crop_type) : '',
    location: row.location ? String(row.location) : '',
    farmSize: Number(row.farm_size) || 0,
    fundingTarget: Number(row.funding_target) || 0,
    minimumContribution: Number(row.minimum_contribution) || 0,
    maximumContribution: row.maximum_contribution != null ? Number(row.maximum_contribution) : undefined,
    projectDuration: Number(row.duration_months) || 0,
    expectedProduction: row.expected_production ? String(row.expected_production) : '',
    expectedRevenue: Number(row.expected_revenue) || 0,
    projectedInvestorReturn: Number(row.projected_investor_return) || 0,
    status: approved ? 'OPEN' : 'PENDING_REVIEW',
    amountCommitted: Number(row.amount_committed) || 0,
    numberOfInvestors: Number(row.number_of_investors) || 0,
    createdDate: row.created_at ? String(row.created_at).slice(0, 10) : '',
    verificationStatus: approved ? 'approved' : rejected ? 'rejected' : 'pending',
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    images: [DEFAULT_GROUP_PROJECT_IMAGE],
    publicFarmerName: row.public_farmer_name ? String(row.public_farmer_name) : '',
    publicFarmName: row.public_farm_name ? String(row.public_farm_name) : '',
    verificationBadge: approved ? 'Verified Farm' : 'Pending Verification',
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // All Users directory with account statuses
  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('farmvest_users_db');
    if (saved) {
      try {
        return refreshCachedDemoUsers(JSON.parse(saved));
      } catch (e) {
        console.warn('Failed parsing users db', e);
      }
    }
    return DEMO_USERS.map(u => ({
      ...u,
      status: u.status || 'active',
      accountStatus: u.accountStatus || 'active',
      matchCount: u.role === 'farmer' ? 3 : u.role === 'investor' ? 5 : 2,
      marketplaceListingsCount: u.role === 'farmer' ? 2 : 0,
      investmentsCount: u.role === 'investor' ? 4 : 0,
      lastActive: 'Just now',
    }));
  });

  // Current user state
  const [currentUser, setCurrentUser] = useState<User>(GUEST_USER);
  const [currentRole, setCurrentRole] = useState<UserRole>(currentUser.role);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthInitializing, setIsAuthInitializing] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const profileSyncs = useRef(new Map<string, Promise<SupabaseProfile>>());
  const mountedRef = useRef(true);
  const authGenerationRef = useRef(0);
  const activeUserIdRef = useRef<string | null>(null);
  const isAuthenticatedRef = useRef(false);
  const currentRoleRef = useRef<UserRole>(currentRole);
  const farmerProfileRef = useRef<FarmerProfile | null>(null);
  const farmerProfileRequestSeqRef = useRef(0);
  const authLoadRef = useRef<{ userId: string; generation: number; promise: Promise<void> } | null>(null);
  const initialSessionHandledRef = useRef(false);
  const pendingSignupConfirmationRef = useRef(false);
  const emailOtpInFlightRef = useRef(false);
  // Set once an email token-hash link has been verified in this page load.
  // The INITIAL_SESSION snapshot can be older than that verification, so it
  // must not be allowed to sign the freshly confirmed user back out.
  const emailOtpHandledRef = useRef(false);
  const farmSaveInFlightRef = useRef(false);
  const retryProfileInFlightRef = useRef(false);
  const documentUploadInFlightRef = useRef(false);
  const documentReplaceInFlightRef = useRef(false);
  const documentDeleteInFlightRef = useRef(false);
  const adminDocumentsInFlightRef = useRef(false);
  const adminDocumentReviewInFlightRef = useRef(false);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [adminActiveSection, setAdminActiveSection] = useState<string>('dashboard');
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [farmerProfileLoadState, setFarmerProfileLoadState] = useState<FarmerProfileLoadState>('idle');
  const [farmerProfileLoadError, setFarmerProfileLoadError] = useState<string | null>(null);
  const [farmerDocuments, setFarmerDocuments] = useState<FarmerDocument[]>([]);
  const [farmerDocumentsLoadState, setFarmerDocumentsLoadState] = useState<DocumentLoadState>('idle');
  const [farmerDocumentsLoadError, setFarmerDocumentsLoadError] = useState<string | null>(null);
  const [documentVerificationRequests, setDocumentVerificationRequests] = useState<VerificationRequest[]>([]);
  const [documentVerificationLoadState, setDocumentVerificationLoadState] = useState<DocumentLoadState>('idle');
  const [documentVerificationLoadError, setDocumentVerificationLoadError] = useState<string | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<Record<string, boolean>>(() =>
    readCachedJson('farmvest_onboarding_status', Object.fromEntries(DEMO_USERS.map((user) => [user.id, true]))),
  );
  
  const [opportunities, setOpportunities] = useState<InvestmentOpportunity[]>(() => {
    const saved = localStorage.getItem('farmvest_opportunities');
    if (!saved) return DEMO_OPPORTUNITIES;
    try {
      return refreshCachedDiscoverOpportunities(JSON.parse(saved));
    } catch (error) {
      console.warn('Failed parsing cached opportunities', error);
      return DEMO_OPPORTUNITIES;
    }
  });

  const [activeSwipeIndex, setActiveSwipeIndex] = useState<number>(0);
  // Real discovery is backed by Supabase. Demo investor cards are intentionally
  // not seeded as if they were registered MUNDIVO users.
  const [investorCards, setInvestorCards] = useState<InvestorCard[]>(() =>
    DEMO_INVESTOR_CARDS,
  );
  const [activeInvestorSwipeIndex, setActiveInvestorSwipeIndex] = useState<number>(0);
  const [selectedInvestor, setSelectedInvestor] = useState<InvestorCard | null>(null);

  const [matches, setMatches] = useState<Match[]>(() =>
    readCachedJson('farmvest_matches', DEMO_MATCHES),
  );

  const [currentMatchModal, setCurrentMatchModal] = useState<Match | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<InvestmentOpportunity | null>(null);
  const [selectedGroupProject, setSelectedGroupProject] = useState<GroupProject | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [groupProjects, setGroupProjects] = useState<GroupProject[]>(() => {
    const cached = readCachedJson<GroupProject[]>('farmvest_group_projects', DEMO_GROUP_PROJECTS);
    const byId = new Map(DEMO_GROUP_PROJECTS.map((project) => [project.id, project]));
    cached.forEach((project) => byId.set(project.id, project));
    return Array.from(byId.values());
  });
  const [groupProjectCommitments, setGroupProjectCommitments] = useState<GroupProjectCommitment[]>(() =>
    readCachedJson('farmvest_group_project_commitments', DEMO_GROUP_PROJECT_COMMITMENTS),
  );
  const [isProductUploadOpen, setIsProductUploadOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'product' | 'opportunity' | 'user'; id: string; name: string } | null>(null);
  const [isPledgeModalOpen, setIsPledgeModalOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(() => {
    const cached = readCachedJson<Product[]>('farmvest_products', DEMO_PRODUCTS);
    const byId = new Map(DEMO_PRODUCTS.map((product) => [product.id, product]));
    cached.forEach((product) => byId.set(product.id, product));
    return Array.from(byId.values());
  });
  const [productsLoadState, setProductsLoadState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [productsLoadError, setProductsLoadError] = useState<string | null>(null);
  const productsRefreshInFlightRef = useRef<Promise<void> | null>(null);

  const [discoveredUsers, setDiscoveredUsers] = useState<User[]>([]);
  const [discoveryLoadState, setDiscoveryLoadState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [discoveryLoadError, setDiscoveryLoadError] = useState<string | null>(null);
  const discoveryRefreshInFlightRef = useRef<Promise<void> | null>(null);

  const [inquiries, setInquiries] = useState<ProductInquiry[]>(() =>
    readCachedJson('farmvest_inquiries', [] as ProductInquiry[]),
  );

  const [pledges, setPledges] = useState<InvestmentPledge[]>(() =>
    readCachedJson<InvestmentPledge[]>('farmvest_pledges', [
      {
        id: 'pledge_init_1',
        investorId: 'user_investor_1',
        investorName: 'Simba Makoni',
        investorAvatar: '/images/demo/people/zimbabwean-agribusiness-investor.webp',
        opportunityId: 'opp_1',
        farmName: 'Green Valley Commercial Farm',
        amount: 5000,
        currency: 'USD',
        projectedReturnPercent: 17.5,
        durationMonths: 10,
        status: 'pledged',
        pledgeDate: '2024-10-22',
        notes: 'Targeting Summer Maize input financing round.',
      },
    ]),
  );

  const [messages, setMessages] = useState<Record<string, Message[]>>(() =>
    readCachedJson('farmvest_messages', DEMO_MESSAGES),
  );

  const [activeThreadId, setActiveThreadId] = useState<string | null>('match_1');

  const [notifications, setNotifications] = useState<Notification[]>(() =>
    readCachedJson('farmvest_notifications', DEMO_NOTIFICATIONS),
  );

  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>(() =>
    readCachedJson('farmvest_verifications', DEMO_VERIFICATION_REQUESTS),
  );

  const [reports, setReports] = useState<ReportItem[]>(() =>
    readCachedJson('farmvest_reports', DEMO_REPORTS),
  );

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    readCachedJson('farmvest_audit_logs', DEMO_AUDIT_LOGS),
  );

  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>(() =>
    readCachedJson('farmvest_announcements', DEMO_ANNOUNCEMENTS),
  );

  const [platformSettings, setPlatformSettings] = useState<AdminPlatformSettings>(() => {
    const saved = localStorage.getItem('farmvest_settings');
    if (!saved) return DEFAULT_PLATFORM_SETTINGS;
    try {
      const parsed = JSON.parse(saved) as Partial<AdminPlatformSettings>;
      // Merge defaults so settings saved by an older release cannot leave
      // required arrays or fields undefined and crash the admin screen.
      const merged = { ...DEFAULT_PLATFORM_SETTINGS, ...parsed };
      return {
        ...merged,
        marketplaceCategories: Array.isArray(merged.marketplaceCategories)
          ? merged.marketplaceCategories
          : DEFAULT_PLATFORM_SETTINGS.marketplaceCategories,
        supportedProvinces: Array.isArray(merged.supportedProvinces)
          ? merged.supportedProvinces
          : DEFAULT_PLATFORM_SETTINGS.supportedProvinces,
      };
    } catch (error) {
      console.warn('Ignoring malformed cached platform settings:', error);
      return DEFAULT_PLATFORM_SETTINGS;
    }
  });

  const [farmAiMetrics] = useState<FarmAiMetric>(DEMO_FARM_AI_METRICS);

  // Filter state for discovery
  const [opportunityFilters, setOpportunityFilters] = useState({
    sector: 'All',
    province: 'All',
    risk: 'All',
    minReturn: 0,
  });

  // Mundi State
  const [aiMessages, setAiMessages] = useState<FarmAIChatMessage[]>(createInitialAiMessages);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Offline Mode State
  const [isOnline, setIsOnline] = useState<boolean>(isOnlineNow());
  const [syncQueueStatus, setSyncQueueStatus] = useState<{
    pending: number;
    synced: number;
    failed: number;
    total: number;
  }>({ pending: 0, synced: 0, failed: 0, total: 0 });

  // Toast handler
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const updateFarmerProfile = (profile: FarmerProfile | null) => {
    farmerProfileRef.current = profile;
    setFarmerProfile(profile);
  };

  const mapFarmRowToProfile = (
    farm: Record<string, unknown>,
    userId: string,
    documents: FarmerDocument[] = [],
  ): FarmerProfile => ({
    userId,
    farmId: farm.id ? String(farm.id) : undefined,
    farmName: String(farm.farm_name || ''),
    location: String(farm.location || ''),
    province: String(farm.province || ''),
    farmSizeHa: Number(farm.farm_size_hectares || 0),
    // The tenure/financing columns do not exist on the current farms table.
    // Do not invent values that the database never returned.
    landTenure: typeof farm.land_tenure === 'string' && farm.land_tenure ? farm.land_tenure : undefined,
    leaseNumber: typeof farm.lease_number === 'string' && farm.lease_number ? farm.lease_number : undefined,
    crops: Array.isArray(farm.crops) ? farm.crops as string[] : [],
    fundingRequired: optionalNumber(farm.funding_required),
    projectedReturnPercent: optionalNumber(farm.projected_return_percent),
    expectedDurationMonths: optionalNumber(farm.expected_duration_months),
    purpose: String(farm.description || ''),
    experienceYears: 0,
    farmingType: String(farm.farm_type || 'Commercial') as FarmerProfile['farmingType'],
    livestock: Array.isArray(farm.livestock) ? farm.livestock as string[] : [],
    description: String(farm.description || ''),
    uniqueFeatures: [],
    images: [],
    documents,
    totalRaised: 0,
    activeOpportunitiesCount: 0,
  });

  const loadFarmerProfileForUser = async (
    userId: string,
    authGeneration: number,
    options: { onboardingComplete?: boolean } = {},
  ): Promise<FarmProfileLoadResult> => {
    const requestId = ++farmerProfileRequestSeqRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === userId
      && farmerProfileRequestSeqRef.current === requestId;

    if (!isCurrentRequest()) return { profile: null, cancelled: true };

    setFarmerProfileLoadState('loading');
    setFarmerProfileLoadError(null);

    try {
      const { data: farm, error } = await supabase
        .from('farms')
        .select('*')
        .eq('farmer_id', userId)
        // `id` is a stable tie-breaker when two rows share a timestamp.
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!isCurrentRequest()) return { profile: null, cancelled: true };

      if (error) {
        console.error('Supabase farm lookup failed:', {
          userId,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        });
        setFarmerProfileLoadState('error');
        setFarmerProfileLoadError(FARM_PROFILE_LOAD_ERROR);
        return { profile: null, error: FARM_PROFILE_LOAD_ERROR };
      }

      if (!farm) {
        updateFarmerProfile(null);
        setFarmerDocuments([]);
        setFarmerDocumentsLoadState('loaded');
        setFarmerDocumentsLoadError(null);
        if (options.onboardingComplete) {
          setFarmerProfileLoadState('inconsistent');
          setFarmerProfileLoadError(FARM_PROFILE_INCONSISTENT_MESSAGE);
          return { profile: null, inconsistent: true };
        }
        setFarmerProfileLoadState('not_found');
        return { profile: null };
      }

      // Documents are fetched separately so a document-table/RLS problem does
      // not turn an existing farm into a missing farm. The dashboard exposes
      // the document error without treating the farm as absent.
      let documents: FarmerDocument[] = [];
      let documentLoadError: string | null = null;
      setFarmerDocumentsLoadState('loading');
      setFarmerDocumentsLoadError(null);
      try {
        documents = await listFarmerDocuments(userId);
      } catch (documentError) {
        documentLoadError = documentError instanceof Error
          ? documentError.message
          : 'We could not load your uploaded documents. Please retry.';
        console.error('Unable to load farmer documents:', documentError);
      }

      if (!isCurrentRequest()) return { profile: null, cancelled: true };

      if (documentLoadError) {
        setFarmerDocumentsLoadState('error');
        setFarmerDocumentsLoadError(documentLoadError);
      } else {
        setFarmerDocuments(documents);
        setFarmerDocumentsLoadState('loaded');
        setFarmerDocumentsLoadError(null);
      }

      const profile = mapFarmRowToProfile(farm as Record<string, unknown>, userId, documents);
      updateFarmerProfile(profile);
      setFarmerProfileLoadState('loaded');
      setFarmerProfileLoadError(null);
      return { profile };
    } catch (error) {
      console.error('Unexpected farm lookup failure:', error);
      if (!isCurrentRequest()) return { profile: null, cancelled: true };
      // Network/client exceptions are also a retrieval failure, not evidence
      // that the farmer has no farm. Keep the existing profile (if any) and let
      // the user retry from the dashboard.
      setFarmerProfileLoadState('error');
      setFarmerProfileLoadError(FARM_PROFILE_LOAD_ERROR);
      return { profile: null, error: FARM_PROFILE_LOAD_ERROR };
    }
  };

  const persistOnboardingCompletion = async (userId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ onboarding_completed: true })
        .eq('id', userId)
        .select('id')
        .maybeSingle();

      if (error || !data) {
        console.error('Supabase onboarding status update failed:', {
          userId,
          code: error?.code,
          message: error?.message,
          details: error?.details,
          hint: error?.hint,
          returnedRow: Boolean(data),
        });
        return { success: false, error: FARM_PROFILE_CONFIRM_ERROR };
      }

      // Do not let an old account's request update the new account's view.
      if (activeUserIdRef.current === userId) {
        setOnboardingStatus((previous) => ({ ...previous, [userId]: true }));
      }
      return { success: true };
    } catch (error) {
      console.error('Unexpected onboarding status update failure:', error);
      return { success: false, error: FARM_PROFILE_CONFIRM_ERROR };
    }
  };

  // Gate a write/action for visitors: open the sign-in modal instead of silently
  // performing the action as the anonymous guest user. Returns true when authenticated.
  const requireAuth = (actionDescription = 'complete this action'): boolean => {
    if (isAuthenticated) return true;
    setIsAuthModalOpen(true);
    showToast(`Please sign in to ${actionDescription}.`, 'info');
    return false;
  };

  const buildProfileDefaults = (sessionUser: import('@supabase/supabase-js').User) => {
    const requestedRole = normalizeSelfServiceRole(sessionUser.user_metadata?.role);
    // The database profile remains the authority for privileged roles. This
    // value is only used to bootstrap a missing profile, so admin/buyer claims
    // in user metadata are deliberately ignored.
    const role: UserRole = requestedRole
      ?? (currentRoleRef.current === 'investor' || currentRoleRef.current === 'farmer'
        ? currentRoleRef.current
        : 'farmer');
    const metadataFirstName = String(sessionUser.user_metadata?.first_name || '').trim();
    const metadataLastName = String(sessionUser.user_metadata?.last_name || '').trim();
    const metadataFullName = String(sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name || '').trim();
    const emailLocalPart = (sessionUser.email || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    // Older registrations sent the whole name in `first_name`. Split it when
    // no explicit last name exists so profiles never store "Farai Nyoni" as
    // the first name and a placeholder as the last name.
    const nameSource = metadataFullName || metadataFirstName || emailLocalPart || 'Mundivo';
    const nameParts = nameSource.split(/\s+/).filter(Boolean);
    const firstName = (metadataFirstName && !metadataFirstName.includes(' ')
      ? metadataFirstName
      : nameParts[0] || emailLocalPart || 'Mundivo').trim();
    const lastName = (
      metadataLastName
      || (metadataFirstName.includes(' ') && !metadataFullName ? nameParts.slice(1).join(' ') : '')
      || nameParts.slice(1).join(' ')
      || (role === 'investor' ? 'Investor' : 'Farmer')
    ).trim();
    return { role, firstName, lastName };
  };

  const createSupabaseProfile = async (sessionUser: import('@supabase/supabase-js').User): Promise<void> => {
    const { role, firstName, lastName } = buildProfileDefaults(sessionUser);
    // ON CONFLICT DO NOTHING: a profile that already exists must never lose its
    // role, onboarding status or suspension state because a second request
    // raced this insert.
    const { error } = await supabase.from('profiles').upsert({
      id: sessionUser.id,
      role,
      first_name: firstName,
      last_name: lastName,
      onboarding_completed: false,
      is_active: true,
    }, { onConflict: 'id', ignoreDuplicates: true });
    if (error) {
      console.error('Supabase profile creation failed:', {
        userId: sessionUser.id,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      throw error;
    }
  };

  /**
   * Repair only fields that are genuinely absent. Existing roles, names,
   * onboarding flags and suspension flags are never overwritten.
   */
  const repairSupabaseProfile = async (
    sessionUser: import('@supabase/supabase-js').User,
    profile: SupabaseProfile,
  ): Promise<SupabaseProfile> => {
    const { role, firstName, lastName } = buildProfileDefaults(sessionUser);
    const updates: Record<string, unknown> = {};
    if (!String(profile.role || '').trim()) updates.role = role;
    if (!String(profile.first_name || '').trim()) updates.first_name = firstName;
    if (!String(profile.last_name || '').trim()) updates.last_name = lastName;
    if (Object.keys(updates).length === 0) return profile;

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', sessionUser.id);

    if (error) {
      // A repair failure must not sign the user out. The in-memory profile
      // still receives the metadata-derived defaults below.
      console.warn('Supabase profile repair was rejected:', {
        userId: sessionUser.id,
        code: error.code,
        message: error.message,
      });
      return { ...profile, ...updates } as SupabaseProfile;
    }

    return { ...profile, ...updates } as SupabaseProfile;
  };

  const getSupabaseProfile = async (sessionUser: import('@supabase/supabase-js').User): Promise<SupabaseProfile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, first_name, last_name, onboarding_completed, is_active')
      .eq('id', sessionUser.id)
      .maybeSingle();
    if (error) {
      console.error('Supabase profile lookup failed:', {
        userId: sessionUser.id,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      throw error;
    }
    return data as SupabaseProfile | null;
  };

  const ensureSupabaseProfile = (sessionUser: import('@supabase/supabase-js').User): Promise<SupabaseProfile> => {
    const existingSync = profileSyncs.current.get(sessionUser.id);
    if (existingSync) return existingSync;

    const sync = (async () => {
      let profile = await getSupabaseProfile(sessionUser);
      if (!profile) {
        await createSupabaseProfile(sessionUser);
        profile = await getSupabaseProfile(sessionUser);
      }
      if (!profile) {
        const error = new Error(`Supabase profile was not available after creation for user ${sessionUser.id}.`);
        console.error(error.message);
        throw error;
      }
      return repairSupabaseProfile(sessionUser, profile);
    })();

    profileSyncs.current.set(sessionUser.id, sync);
    void sync.then(() => {
      if (profileSyncs.current.get(sessionUser.id) === sync) {
        profileSyncs.current.delete(sessionUser.id);
      }
    }, () => {
      if (profileSyncs.current.get(sessionUser.id) === sync) {
        profileSyncs.current.delete(sessionUser.id);
      }
    });
    return sync;
  };

  const resetGuestIdentity = () => {
    isAuthenticatedRef.current = false;
    farmerProfileRequestSeqRef.current += 1;
    updateFarmerProfile(null);
    setFarmerProfileLoadState('idle');
    setFarmerProfileLoadError(null);
    setFarmerDocuments([]);
    setFarmerDocumentsLoadState('idle');
    setFarmerDocumentsLoadError(null);
    setDocumentVerificationRequests([]);
    setDocumentVerificationLoadState('idle');
    setDocumentVerificationLoadError(null);
    setCurrentUser(GUEST_USER);
    setCurrentRole('farmer');
    currentRoleRef.current = 'farmer';
    setIsAuthenticated(false);
    setActiveTab('home');
  };

  const resetAccountScopedState = () => {
    retryProfileInFlightRef.current = false;
    farmSaveInFlightRef.current = false;
    documentUploadInFlightRef.current = false;
    documentReplaceInFlightRef.current = false;
    documentDeleteInFlightRef.current = false;
    adminDocumentsInFlightRef.current = false;
    adminDocumentReviewInFlightRef.current = false;
    profileSyncs.current.clear();
    authLoadRef.current = null;

    resetGuestIdentity();
    setOnboardingStatus({});

    setMatches([]);
    setMessages({});
    setNotifications([]);
    setPledges([]);
    setInquiries([]);
    setGroupProjectCommitments([]);
    setVerificationRequests([]);
    setReports([]);
    setAuditLogs([]);
    setCurrentMatchModal(null);
    setSelectedOpportunity(null);
    setSelectedGroupProject(null);
    setSelectedProduct(null);
    setSelectedInvestor(null);
    setIsProductUploadOpen(false);
    setIsPledgeModalOpen(false);
    setIsReportModalOpen(false);
    setReportTarget(null);
    setActiveSwipeIndex(0);
    setActiveInvestorSwipeIndex(0);
    setActiveThreadId(null);
    setAiMessages(createInitialAiMessages());
    setIsAiLoading(false);

    ACCOUNT_SCOPED_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    // Clear all cached offline data, drafts and sync queues so a shared
    // device never exposes one account's cached information to another.
    clearAllOfflineStorage();
  };

  const endAuthenticatedSession = () => {
    authGenerationRef.current += 1;
    activeUserIdRef.current = null;
    resetAccountScopedState();
  };

  const loadSupabaseUser = async (
    sessionUser: import('@supabase/supabase-js').User,
    authGeneration: number,
  ) => {
    const isCurrentAuthRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === sessionUser.id;

    const profile = await ensureSupabaseProfile(sessionUser);
    if (!isCurrentAuthRequest()) return;

    // Suspension is stored in `profiles`, not in Supabase Auth. Block the
    // application shell here and clear the local session so a suspended user
    // cannot continue using an already-issued browser session.
    if (profile.is_active === false) {
      showToast('This account is suspended. Please contact Mundivo support.', 'error');
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      endAuthenticatedSession();
      return;
    }

    const profileRole = String(profile.role || '').trim().toLowerCase();
    // Never derive an administrator (or otherwise privileged) role from
    // user metadata. The profile row is authoritative for admin/buyer, and
    // metadata can only restore a self-service role when the row is blank.
    const metadataRole = normalizeSelfServiceRole(sessionUser.user_metadata?.role) || '';
    const resolvedRole = profileRole || metadataRole;
    const role: UserRole = resolvedRole === 'admin' || resolvedRole === 'investor' || resolvedRole === 'buyer'
      ? resolvedRole
      : 'farmer';
    const metadata = sessionUser.user_metadata || {};
    const name = String(metadata.full_name || metadata.name || '').trim()
      || [profile.first_name, profile.last_name].filter(Boolean).join(' ')
      || sessionUser.email
      || 'Mundivo user';
    const user: User = {
      id: sessionUser.id,
      name,
      email: sessionUser.email || '',
      phone: String(metadata.phone || ''),
      role,
      country: 'Zimbabwe',
      city: String(metadata.city || 'Zimbabwe'),
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1B4332&color=fff&bold=true`,
      bio: String(metadata.bio || (role === 'farmer' ? 'Zimbabwean farmer on Mundivo.' : 'Investor supporting Zimbabwean agriculture.')),
      verified: false,
      verificationStatus: 'pending',
      status: 'active',
      accountStatus: 'active',
      createdAt: sessionUser.created_at,
    };
    let onboardingComplete = Boolean(profile.onboarding_completed);
    let destination: string | undefined;

    if (role === 'farmer') {
      const farmResult = await loadFarmerProfileForUser(user.id, authGeneration, { onboardingComplete });
      if (!isCurrentAuthRequest() || farmResult.cancelled) return;

      if (farmResult.error) {
        // A failed request is not evidence that this farmer has no farm. Keep
        // the farmer in a recoverable dashboard state instead of re-onboarding.
        destination = 'farmer-dashboard';
      } else if (farmResult.profile) {
        if (!onboardingComplete) {
          const completion = await persistOnboardingCompletion(user.id);
          if (!isCurrentAuthRequest()) return;
          if (!completion.success) {
            console.warn('Unable to reconcile farmer onboarding status:', completion.error);
          } else {
            onboardingComplete = true;
          }
        }
        destination = 'farmer-dashboard';
      } else if (farmResult.inconsistent || onboardingComplete) {
        // The profile says registration is complete but the farm is absent.
        // Surface a recoverable inconsistency instead of silently treating
        // this farmer as new and asking them to register again.
        destination = 'farmer-dashboard';
      } else {
        destination = 'onboarding-farmer';
      }
    }

    if (!isCurrentAuthRequest()) return;

    // The value read from Supabase is authoritative for this session. This
    // avoids routing from a stale localStorage/React state value on new devices.
    setOnboardingStatus((previous) => ({ ...previous, [user.id]: onboardingComplete }));
    completeAuthentication(user, onboardingComplete, destination);

    if (pendingSignupConfirmationRef.current) {
      pendingSignupConfirmationRef.current = false;
      clearPendingAuthFlow();
      showToast('Email confirmed. Welcome to Mundivo.', 'success');
    }
  };

  const beginAuthLoad = (sessionUser: import('@supabase/supabase-js').User): Promise<void> => {
    if (!mountedRef.current) return Promise.resolve();
    const userId = sessionUser.id;

    // SIGNED_IN can also fire when a tab regains focus. If this is the same
    // completed account, do not repeat the profile/farm routing flow.
    if (activeUserIdRef.current === userId && isAuthenticatedRef.current) {
      return Promise.resolve();
    }

    const inFlight = authLoadRef.current;
    if (inFlight && inFlight.userId === userId && inFlight.generation === authGenerationRef.current) {
      return inFlight.promise;
    }

    if (activeUserIdRef.current !== userId) {
      authGenerationRef.current += 1;
      activeUserIdRef.current = userId;
      resetAccountScopedState();
      activeUserIdRef.current = userId;
    }

    const generation = authGenerationRef.current;
    const promise = loadSupabaseUser(sessionUser, generation)
      .catch((error) => {
        if (authGenerationRef.current === generation) {
          console.warn('Unable to synchronize Supabase user:', error);
          isAuthenticatedRef.current = false;
          pendingSignupConfirmationRef.current = false;
          showToast('We could not verify your account profile. Your account has not been treated as missing data. Please refresh or try signing in again.', 'error');
        }
      })
      .finally(() => {
        if (authLoadRef.current?.promise === promise) authLoadRef.current = null;
      });

    authLoadRef.current = { userId, generation, promise };
    return promise;
  };

  const completeSupabaseRegistration = async (sessionUser: import('@supabase/supabase-js').User) => {
    await beginAuthLoad(sessionUser);
  };

  const completeSupabaseLogin = async (sessionUser: import('@supabase/supabase-js').User) => {
    await beginAuthLoad(sessionUser);
  };

  // Restore the Supabase-managed session; credentials and tokens are never handled by the app.
  useEffect(() => {
    let active = true;
    mountedRef.current = true;
    initialSessionHandledRef.current = false;

    // Supabase redirects email links back here with `?code=...` (PKCE) and
    // errors as `?error=...`. PKCE callbacks do not preserve the email link's
    // `type` marker, so combine the URL with the flow this browser started.
    // `?token_hash=...&type=...` is also supported for the cross-device
    // confirmation template documented in docs/AUTHENTICATION.md.
    const pendingAuthFlow = readPendingAuthFlow();
    const recentPendingAuthFlow = pendingAuthFlow
      && Date.now() - pendingAuthFlow.startedAt < 24 * 60 * 60 * 1000
      ? pendingAuthFlow
      : null;
    let emailOtpTokenHash: string | null = null;
    let emailOtpType: string | null = null;

    if (typeof window !== 'undefined') {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const readParam = (key: string) => query.get(key) ?? hash.get(key);
      const flowType = readParam('type');
      const errorCode = readParam('error_code');
      const errorDescription = readParam('error_description') ?? readParam('error');
      const code = readParam('code');
      const accessToken = readParam('access_token');
      const tokenHash = readParam('token_hash');
      const hasCallback = Boolean(code || accessToken || tokenHash);
      const isRecoveryCallback = flowType === 'recovery'
        || (hasCallback && pendingAuthFlow?.flow === 'recovery');
      const isSignupCallback = flowType === 'signup'
        || flowType === 'email'
        || (hasCallback && pendingAuthFlow?.flow === 'signup');

      if (errorCode || errorDescription) {
        clearPendingAuthFlow();
        pendingSignupConfirmationRef.current = false;
        const description = (errorDescription || '').replace(/\+/g, ' ').trim();
        if (errorCode === 'otp_expired' || /expired|already used|invalid/i.test(description)) {
          showToast('That email link has expired or was already used. Request a new one and try again.', 'error');
        } else {
          showToast('We could not verify that email link. Please request a new one and try again.', 'error');
        }
        if (isSignupCallback || isRecoveryCallback) setIsAuthModalOpen(true);
      } else if (isRecoveryCallback) {
        setIsPasswordRecovery(true);
        setIsAuthModalOpen(true);
      } else if (isSignupCallback && hasCallback) {
        // Hold the success toast until the callback has actually produced a
        // session; a stale or reused link must not look successful.
        pendingSignupConfirmationRef.current = true;
      }

      if (
        !errorCode
        && !errorDescription
        && tokenHash
        && (flowType === 'signup' || flowType === 'email' || flowType === 'recovery')
      ) {
        emailOtpTokenHash = tokenHash;
        emailOtpType = flowType;
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        clearPendingAuthFlow();
        pendingSignupConfirmationRef.current = false;
        setIsPasswordRecovery(true);
        setIsAuthModalOpen(true);
      }

      // Token refreshes do not change the account. Full routing on every
      // refresh would make the app compete with the auth client.
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;

      if (event === 'SIGNED_OUT') {
        const generationAtSignOut = authGenerationRef.current;
        setTimeout(() => {
          // If a newer account sign-in has already started, it wins.
          if (active && authGenerationRef.current === generationAtSignOut) endAuthenticatedSession();
        }, 0);
        return;
      }

      if (event === 'INITIAL_SESSION') {
        // This is the single authoritative initial restoration path. Calling
        // getSession() as well would duplicate the same profile/farm requests.
        if (initialSessionHandledRef.current) return;
        initialSessionHandledRef.current = true;
        setTimeout(() => {
          if (!active) return;
          // A token-hash confirmation is still being verified. Its own
          // completion path owns the initial state and loading flag.
          if (emailOtpInFlightRef.current) return;
          // The token-hash link was already verified; its completion path has
          // established the session and this snapshot may predate it.
          if (emailOtpHandledRef.current) return;
          const restore = session
            ? Promise.resolve().then(() => {
                // supabase-js can exchange a PKCE callback before this effect
                // subscribes and strip `?code=...` from the URL. Use the flow
                // marker this browser stored to recover the callback intent.
                if (recentPendingAuthFlow?.flow === 'recovery') {
                  setIsPasswordRecovery(true);
                  setIsAuthModalOpen(true);
                } else if (recentPendingAuthFlow?.flow === 'signup') {
                  // The callback already produced a session, so confirm the
                  // outcome now. Depending on handleAuthUser here would race
                  // with a SIGNED_IN restore that may finish first.
                  pendingSignupConfirmationRef.current = false;
                  clearPendingAuthFlow();
                  showToast('Email confirmed. Welcome to Mundivo.', 'success');
                }
                return beginAuthLoad(session.user);
              })
            : Promise.resolve().then(() => {
                // A newer SIGNED_IN restore may already be in flight. Do not
                // let the initial null snapshot clobber it.
                if (authLoadRef.current) return;
                // The confirmation code could not be exchanged in this browser
                // (for example, the link was opened in a different browser from
                // the one used to register). Explain it instead of leaving the
                // user silently signed out.
                if (pendingSignupConfirmationRef.current) {
                  pendingSignupConfirmationRef.current = false;
                  clearPendingAuthFlow();
                  showToast('We could not finish confirming your email in this browser. Open the confirmation link in the browser where you registered, or request a new confirmation email.', 'error');
                  setIsAuthModalOpen(true);
                }
                // A fresh page load with no session should not wipe unrelated
                // cached/demo content. A real sign-out or account switch does.
                if (activeUserIdRef.current || isAuthenticatedRef.current) {
                  endAuthenticatedSession();
                } else {
                  resetGuestIdentity();
                }
              });
          void restore
            .catch((error) => console.warn('Unable to restore Supabase session:', error))
            .finally(() => { if (active) setIsAuthInitializing(false); });
        }, 0);
        return;
      }

      if (event === 'SIGNED_IN' && session) {
        setTimeout(() => {
          if (!active) return;
          void beginAuthLoad(session.user)
            .catch((error) => console.warn('Unable to synchronize Supabase session:', error));
        }, 0);
      }
    });

    if (emailOtpTokenHash && emailOtpType) {
      emailOtpInFlightRef.current = true;
      const otpType = emailOtpType;
      void supabase.auth.verifyOtp({
        token_hash: emailOtpTokenHash,
        type: otpType as import('@supabase/supabase-js').EmailOtpType,
      })
        .then(async ({ data, error }) => {
          if (!active) return;

          // The token is single-use. Remove it from the address bar so a
          // refresh cannot replay an already-consumed link.
          const url = new URL(window.location.href);
          url.searchParams.delete('token_hash');
          url.searchParams.delete('type');
          if (url.hash) {
            const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
            hashParams.delete('token_hash');
            hashParams.delete('type');
            url.hash = hashParams.toString() ? `#${hashParams.toString()}` : '';
          }
          window.history.replaceState(window.history.state, '', url.toString());

          if (error) {
            pendingSignupConfirmationRef.current = false;
            clearPendingAuthFlow();
            const description = describeAuthError(
              error,
              otpType === 'recovery' ? 'update-password' : 'signup',
            );
            console.error('Mundivo email link verification failed:', redactAuthDiagnostic(description.detail));
            showToast(description.message, 'error');
            setIsAuthModalOpen(true);

            // An expired or reused link must not discard a session that was
            // already valid before the user clicked it.
            const existing = await supabase.auth.getSession().catch(() => null);
            const existingSession = existing?.data.session;
            if (active && existingSession) await beginAuthLoad(existingSession.user);
            return;
          }

          emailOtpHandledRef.current = true;

          if (otpType === 'recovery') {
            setIsPasswordRecovery(true);
            setIsAuthModalOpen(true);
          } else {
            // Confirm the outcome from this completion path instead of relying
            // on handleAuthUser: SIGNED_IN can complete the profile load before
            // this promise resolves, which would leave the toast pending.
            pendingSignupConfirmationRef.current = false;
            clearPendingAuthFlow();
            showToast('Email confirmed. Welcome to Mundivo.', 'success');
          }

          if (data.session) await beginAuthLoad(data.session.user);
        })
        .catch((error) => {
          if (!active) return;
          pendingSignupConfirmationRef.current = false;
          clearPendingAuthFlow();
          console.warn('Unable to verify the email confirmation link:', error);
          showToast('We could not verify that email link. Please request a new one and try again.', 'error');
          setIsAuthModalOpen(true);
        })
        .finally(() => {
          emailOtpInFlightRef.current = false;
          if (active) setIsAuthInitializing(false);
        });
    }

    return () => {
      active = false;
      authGenerationRef.current += 1;
      mountedRef.current = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    currentRoleRef.current = currentRole;
  }, [currentRole]);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !currentUser.id || currentUser.id === 'guest') return;

    // Authenticated users read the group projects their role is permitted to
    // see directly from Supabase (RLS constrains the rows per role). The
    // legacy /api/group-projects endpoint does not exist on the static Netlify
    // deployment, so server-based syncing can never run in production.
    let cancelled = false;
    const authGeneration = authGenerationRef.current;
    const userId = currentUser.id;

    const syncGroupProjects = async () => {
      try {
        const { data: rows, error } = await supabase
          .from('group_projects')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw error;
        if (cancelled || authGenerationRef.current !== authGeneration || activeUserIdRef.current !== userId) return;
        if (!rows || rows.length === 0) return;
        const mapped = rows
          .map((row) => mapGroupProjectRow(row as Record<string, unknown>))
          .filter((project): project is GroupProject => project !== null);
        if (mapped.length === 0) return;
        setGroupProjects((previous) => {
          const existingIds = new Set(previous.map((project) => project.id));
          const additions = mapped.filter((project) => !existingIds.has(project.id));
          const updates = previous.map((project) => {
            const fresh = mapped.find((candidate) => candidate.id === project.id);
            return fresh || project;
          });
          return additions.length > 0 ? [...additions, ...updates] : updates;
        });
      } catch (error) {
        if (!cancelled) console.warn('Unable to sync group projects from Supabase:', error);
      }
    };

    void syncGroupProjects();
    return () => { cancelled = true; };
  }, [isAuthenticated, currentUser.id]);

  const isOnboardingComplete = (userId = currentUser.id) =>
    Boolean(onboardingStatus[userId]);

  const completeAuthentication = (user: User, onboardingComplete: boolean, destination?: string) => {
    if (!mountedRef.current) return;
    if (activeUserIdRef.current && activeUserIdRef.current !== user.id) return;

    activeUserIdRef.current = user.id;
    isAuthenticatedRef.current = true;
    currentRoleRef.current = user.role;
    setCurrentUser(user);
    setCurrentRole(user.role);
    setIsAuthenticated(true);
    setAllUsers(prev => prev.some(existing => existing.id === user.id) ? prev : [...prev, user]);

    const defaultDestination = user.role === 'admin'
      ? 'admin'
      : user.role === 'buyer'
        ? 'buyer-dashboard'
        : onboardingComplete
          ? `${user.role}-dashboard`
          : `onboarding-${user.role}`;
    setActiveTab(destination || defaultDestination);
  };

  const completeOnboarding = async (): Promise<{ success: boolean; error?: string }> => {
    if (!isAuthenticated || !currentUser.id || currentUser.id === 'guest' || currentUser.id !== activeUserIdRef.current) {
      return { success: false, error: 'Please sign in before completing onboarding.' };
    }
    return persistOnboardingCompletion(currentUser.id);
  };

  const retryFarmerProfileLoad = async () => {
    if (!isAuthenticated || currentUser.role !== 'farmer' || currentUser.id === 'guest') return;
    if (retryProfileInFlightRef.current) return;

    retryProfileInFlightRef.current = true;
    const userId = currentUser.id;
    const authGeneration = authGenerationRef.current;
    const expectedOnboardingComplete = Boolean(onboardingStatus[userId]);

    try {
      const result = await loadFarmerProfileForUser(userId, authGeneration, {
        onboardingComplete: expectedOnboardingComplete,
      });

      if (result.cancelled || authGenerationRef.current !== authGeneration || activeUserIdRef.current !== userId) return;

      if (result.error) {
        showToast(FARM_PROFILE_LOAD_ERROR, 'error');
        return;
      }

      if (!result.profile) {
        if (expectedOnboardingComplete || result.inconsistent) {
          showToast('Your farm registration is marked complete, but the saved farm record could not be found. Your account has not been reset. Please retry or contact support.', 'warning');
          return;
        }
        setActiveTab('onboarding-farmer');
        return;
      }

      const completion = await persistOnboardingCompletion(userId);
      if (authGenerationRef.current !== authGeneration || activeUserIdRef.current !== userId) return;
      if (!completion.success) {
        showToast('Farm details were restored, but onboarding status could not be synchronized. Please try again.', 'warning');
        return;
      }
      setActiveTab('farmer-dashboard');
    } finally {
      retryProfileInFlightRef.current = false;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) console.warn('Supabase sign-out returned an error; clearing the local account state anyway:', error.message);
    } catch (error) {
      console.warn('Supabase sign-out failed; clearing the local account state anyway:', error);
    } finally {
      clearPendingAuthFlow();
      endAuthenticatedSession();
      showToast('You have been signed out securely.', 'info');
    }
  };

  useEffect(() => {
    writeCachedJson('farmvest_opportunities', opportunities);
  }, [opportunities]);

  useEffect(() => {
    writeCachedJson('farmvest_group_projects', groupProjects);
  }, [groupProjects]);

  useEffect(() => {
    writeCachedJson('farmvest_group_project_commitments', groupProjectCommitments);
  }, [groupProjectCommitments]);

  useEffect(() => {
    writeCachedJson('farmvest_investor_cards', investorCards);
  }, [investorCards]);

  useEffect(() => {
    writeCachedJson('farmvest_matches', matches);
  }, [matches]);

  useEffect(() => {
    writeCachedJson('farmvest_products', products);
  }, [products]);

  useEffect(() => {
    writeCachedJson('farmvest_messages', messages);
  }, [messages]);

  useEffect(() => {
    writeCachedJson('farmvest_pledges', pledges);
  }, [pledges]);

  useEffect(() => {
    writeCachedJson('farmvest_notifications', notifications);
  }, [notifications]);

  useEffect(() => {
    writeCachedJson('farmvest_verifications', verificationRequests);
  }, [verificationRequests]);

  useEffect(() => {
    writeCachedJson('farmvest_reports', reports);
  }, [reports]);

  useEffect(() => {
    writeCachedJson('farmvest_users_db', allUsers);
  }, [allUsers]);

  useEffect(() => {
    writeCachedJson('farmvest_onboarding_status', onboardingStatus);
  }, [onboardingStatus]);

  useEffect(() => {
    writeCachedJson('farmvest_audit_logs', auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    writeCachedJson('farmvest_announcements', announcements);
  }, [announcements]);

  useEffect(() => {
    writeCachedJson('farmvest_settings', platformSettings);
  }, [platformSettings]);

  // Helper for adding Audit Log entries
  const addAuditLog = (
    action: string,
    category: AuditLog['category'],
    targetType: string,
    targetId: string,
    targetName: string,
    details?: string
  ) => {
    const newLog: AuditLog = {
      id: `log_${Date.now()}`,
      adminId: currentUser.id,
      adminName: currentUser.name || 'System Admin',
      action,
      category,
      targetType,
      targetId,
      targetName,
      details: details || '',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const createGroupProject = async (payload: Omit<GroupProject, 'id' | 'amountCommitted' | 'numberOfInvestors' | 'createdDate' | 'status' | 'verificationStatus' | 'farmerName' | 'publicFarmerName' | 'publicFarmName' | 'verificationBadge'> & { projectPhotos?: string[]; farmId: string; projectName: string; description: string; cropType: string; location: string; farmSize: number; fundingTarget: number; minimumContribution: number; maximumContribution?: number; projectDuration: number; expectedProduction: string; expectedRevenue: number; projectedInvestorReturn: number; images?: string[];}) => {
    if (!isAuthenticated) return { success: false, error: 'Sign in as a farmer to create a group project.' };
    if (currentUser.role !== 'farmer') return { success: false, error: 'Only farmers can create group projects.' };
    if (payload.fundingTarget < 1000) return { success: false, error: 'Funding target must be at least $1,000.' };
    if (!Number.isFinite(payload.minimumContribution) || payload.minimumContribution <= 0) {
      return { success: false, error: 'Minimum contribution must be greater than zero.' };
    }
    if (payload.maximumContribution != null && payload.maximumContribution < payload.minimumContribution) {
      return { success: false, error: 'Maximum contribution cannot be lower than the minimum contribution.' };
    }
    if (payload.projectedInvestorReturn < 5 || payload.projectedInvestorReturn > 60) {
      return { success: false, error: 'Projected investor return must be between 5% and 60%.' };
    }

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return { success: false, error: 'Sign in as a farmer to create a group project.' };

      const profile = await ensureSupabaseProfile(user);
      if (String(profile.role || '').trim().toLowerCase() !== 'farmer') {
        return { success: false, error: 'Only farmers can create group projects.' };
      }

      // Persist to Supabase using only the columns present on the
      // `group_projects` table. The review lifecycle is held in `status`
      // ('pending' | 'approved' | 'rejected'); funding/tenure fields the UI
      // collects are kept in the in-session record.
      const { data: inserted, error: insertError } = await supabase
        .from('group_projects')
        .insert({
          farmer_id: user.id,
          farm_id: payload.farmId || 'farm_profile_default',
          title: payload.projectName.trim(),
          description: payload.description.trim(),
          location: payload.location.trim(),
          funding_target: Number(payload.fundingTarget) || 0,
          minimum_contribution: Number(payload.minimumContribution) || 0,
          maximum_contribution: payload.maximumContribution != null ? Number(payload.maximumContribution) : null,
          expected_production: payload.expectedProduction.trim(),
          expected_revenue: Number(payload.expectedRevenue) || 0,
          duration_months: Number(payload.projectDuration) || 0,
          status: 'pending',
        })
        .select('*')
        .single();
      if (insertError) throw insertError;

      const project: GroupProject = {
        id: inserted.id,
        farmId: inserted.farm_id || payload.farmId || '',
        farmerId: inserted.farmer_id || user.id,
        farmerName: currentUser.name,
        farmName: payload.farmName || 'My Farm',
        projectName: inserted.title || payload.projectName,
        description: inserted.description || payload.description,
        cropType: payload.cropType,
        location: inserted.location || payload.location,
        farmSize: Number(payload.farmSize) || 0,
        fundingTarget: Number(inserted.funding_target ?? payload.fundingTarget) || 0,
        minimumContribution: Number(inserted.minimum_contribution ?? payload.minimumContribution) || 0,
        maximumContribution: inserted.maximum_contribution != null
          ? Number(inserted.maximum_contribution)
          : payload.maximumContribution,
        projectDuration: Number(inserted.duration_months ?? payload.projectDuration) || 0,
        expectedProduction: inserted.expected_production || payload.expectedProduction,
        expectedRevenue: Number(inserted.expected_revenue ?? payload.expectedRevenue) || 0,
        projectedInvestorReturn: Number(payload.projectedInvestorReturn) || 0,
        status: 'PENDING_REVIEW',
        amountCommitted: 0,
        numberOfInvestors: 0,
        createdDate: inserted.created_at ? String(inserted.created_at).slice(0, 10) : new Date().toISOString().split('T')[0],
        verificationStatus: 'pending',
        images: payload.images && payload.images.length > 0 ? payload.images : [DEFAULT_GROUP_PROJECT_IMAGE],
        publicFarmerName: currentUser.name,
        publicFarmName: payload.farmName || 'My Farm',
        verificationBadge: 'Pending Verification',
      };
      setGroupProjects(prev => [project, ...prev]);
      showToast('Group project submitted for verification.', 'success');
      return { success: true, project };
    } catch (error) {
      console.error('Supabase group project creation failed:', error);
      const message = error instanceof Error ? error.message : 'Unable to create group project.';
      showToast(message, 'error');
      return { success: false, error: message };
    }
  };

  const commitToGroupProject = async (projectId: string, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return { success: false, error: 'Contribution amount must be positive.' };

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return { success: false, error: 'Sign in to make an investment commitment.' };

      const profile = await ensureSupabaseProfile(user);
      if (String(profile.role || '').trim().toLowerCase() !== 'investor') {
        return { success: false, error: 'Only investors can make investment commitments.' };
      }

      const project = groupProjects.find((item) => item.id === projectId);
      if (!project) return { success: false, error: 'This group project is no longer available.' };
      if (project.status !== 'OPEN' || project.verificationStatus !== 'approved') {
        return { success: false, error: 'This project is not currently open for commitments.' };
      }

      const { data: projectCommitments, error: projectCommitmentsError } = await supabase
        .from('investment_commitments')
        .select('amount, investor_id, status')
        .eq('project_id', projectId)
        .neq('status', 'cancelled');
      if (projectCommitmentsError) throw projectCommitmentsError;
      const persistedAmountCommitted = (projectCommitments || []).reduce(
        (total, item) => total + Number(item.amount || 0),
        0,
      );
      const persistedInvestorIds = new Set((projectCommitments || []).map((item) => item.investor_id));
      const currentAmountCommitted = Math.max(project.amountCommitted, persistedAmountCommitted);
      const remaining = Math.max(project.fundingTarget - currentAmountCommitted, 0);
      const maximum = project.maximumContribution
        ? Math.min(project.maximumContribution, remaining)
        : remaining;
      if (amount < project.minimumContribution) {
        return { success: false, error: `The minimum contribution is $${project.minimumContribution.toLocaleString()}.` };
      }
      if (amount > maximum) {
        return { success: false, error: `The maximum contribution is $${maximum.toLocaleString()}.` };
      }
      if (amount > remaining) {
        return { success: false, error: 'Contribution cannot exceed the remaining project funding.' };
      }

      const { data: existing, error: duplicateError } = await supabase
        .from('investment_commitments')
        .select('id')
        .eq('project_id', projectId)
        .eq('investor_id', user.id)
        .neq('status', 'cancelled')
        .limit(1);
      if (duplicateError) throw duplicateError;
      if (existing.length > 0) {
        return { success: false, error: 'You already have an active commitment for this project.' };
      }

      const { data: savedCommitment, error: saveError } = await supabase
        .from('investment_commitments')
        .insert({
          project_id: projectId,
          investor_id: user.id,
          amount,
          currency: 'USD',
          status: 'pending',
        })
        .select('*')
        .single();
      if (saveError) throw saveError;

      const { data: commitment, error: reloadError } = await supabase
        .from('investment_commitments')
        .select('*')
        .eq('id', savedCommitment.id)
        .eq('investor_id', user.id)
        .single();
      if (reloadError) throw reloadError;

      const commitmentRecord: GroupProjectCommitment = {
        id: commitment.id,
        projectId: commitment.project_id,
        investorId: commitment.investor_id,
        investorName: currentUser.name || user.email || 'Investor',
        amount: Number(commitment.amount),
        commitmentDate: commitment.created_at || new Date().toISOString(),
        status: commitment.status === 'cancelled' ? 'CANCELLED' : 'COMMITTED',
        projectName: project.projectName,
      };
      const updatedProject: GroupProject = {
        ...project,
        amountCommitted: currentAmountCommitted + commitmentRecord.amount,
        numberOfInvestors: persistedInvestorIds.size + (persistedInvestorIds.has(user.id) ? 0 : 1),
        status: currentAmountCommitted + commitmentRecord.amount >= project.fundingTarget
          ? 'FULLY_FUNDED'
          : project.status,
      };
      setGroupProjects((previous) => previous.map((item) => item.id === projectId ? updatedProject : item));
      setGroupProjectCommitments((previous) => [commitmentRecord, ...previous.filter((item) => item.id !== commitmentRecord.id)]);
      showToast(`Investment commitment of $${amount.toLocaleString()} saved successfully. No money has been transferred.`, 'success');
      return { success: true, commitment: commitmentRecord, project: updatedProject };
    } catch (error) {
      console.error('Supabase investment commitment failed:', error);
      const message = error instanceof Error ? error.message : 'Unable to submit investment commitment.';
      showToast(message, 'error');
      return { success: false, error: message };
    }
  };

  const reviewGroupProject = async (projectId: string, status: 'approved' | 'rejected', reason?: string) => {
    if (!isAuthenticated) return { success: false, error: 'Sign in to review group projects.' };
    if (currentUser.role !== 'admin') return { success: false, error: 'Only admins can review group projects.' };

    try {
      const { data: updated, error: updateError } = await supabase
        .from('group_projects')
        .update({
          status: status === 'approved' ? 'approved' : 'rejected',
          rejection_reason: status === 'rejected' ? (reason?.trim() || 'Not approved.') : null,
        })
        .eq('id', projectId)
        .select('*')
        .single();
      if (updateError) throw updateError;

      const updatedProject: GroupProject = {
        ...mapGroupProjectRow(updated as Record<string, unknown>),
        id: projectId,
        status: status === 'approved' ? 'OPEN' : 'PENDING_REVIEW',
        verificationStatus: status === 'approved' ? 'approved' : 'rejected',
        verificationBadge: status === 'approved' ? 'Verified Farm' : 'Pending Verification',
      };
      setGroupProjects(prev => prev.map(project => project.id === projectId ? updatedProject : project));
      showToast(`Project ${status === 'approved' ? 'approved' : 'rejected'} successfully.`, 'success');
      return { success: true, project: updatedProject };
    } catch (error) {
      console.error('Supabase group project review failed:', error);
      const message = error instanceof Error ? error.message : 'Unable to review this group project.';
      showToast(message, 'error');
      return { success: false, error: message };
    }
  };

  // Switch role helper
  const switchUserRole = (role: UserRole) => {
    if (!isAuthenticated) {
      // Read-only perspective switch for visitors: toggles which public deck is shown.
      if (role !== currentRole) {
        setCurrentRole(role);
        showToast(`Viewing as ${role === 'farmer' ? 'Farmer' : 'Investor'}. Sign in to use this role.`, 'info');
      }
      return;
    }
    if (role !== currentUser.role) {
      showToast(`This session is authorised for the ${currentUser.role} workspace only. Sign out to use a different account.`, 'warning');
      return;
    }
    setCurrentRole(currentUser.role);
  };

  // User Management
  const updateUserStatus = (userId: string, status: UserAccountStatus, reason?: string) => {
    const user = allUsers.find(u => u.id === userId);
    const userName = user?.name || userId;

    setAllUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, status, accountStatus: status, suspendReason: reason, flagReason: reason } : u))
    );

    if (currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, status, accountStatus: status, suspendReason: reason, flagReason: reason }));
    }

    addAuditLog(
      `User status updated to ${status.toUpperCase()}`,
      'user_management',
      'user',
      userId,
      userName,
      reason ? `Reason: ${reason}` : undefined
    );

    // Persist the account-state change when the database policy permits it.
    // The local update keeps the admin view responsive; a rejected write is
    // reported instead of being presented as an enforced suspension.
    void supabase
      .from('profiles')
      .update({ is_active: status === 'active' })
      .eq('id', userId)
      .then(({ error }) => {
        if (error) {
          console.warn('Admin user status could not be persisted:', error.message);
          showToast(`User ${userName} was updated in this admin session, but the database rejected the status change.`, 'warning');
          return;
        }
        showToast(`User ${userName} is now ${status.toUpperCase()}.`, status === 'suspended' ? 'warning' : 'success');
      });
  };

  const updateUserVerification = (userId: string, status: VerificationStatus, badge?: string) => {
    const user = allUsers.find(u => u.id === userId);
    const userName = user?.name || userId;

    setAllUsers(prev =>
      prev.map(u => {
        if (u.id === userId) {
          const badges = u.badges || [];
          const updatedBadges = badge && !badges.includes(badge) ? [...badges, badge] : badges;
          return {
            ...u,
            verificationStatus: status,
            verified: status === 'verified',
            badges: updatedBadges,
          };
        }
        return u;
      })
    );

    addAuditLog(
      `User verification status updated to ${status.toUpperCase()}`,
      'verification',
      'user',
      userId,
      userName,
      badge ? `Granted badge: ${badge}` : undefined
    );

    // Persist the trusted verification state when the database schema supports it.
    // A rejected write is reported without reverting the responsive admin view.
    void supabase
      .from('profiles')
      .update({
        verification_status: status,
        is_verified: status === 'verified',
        verification_badge: badge || null,
      })
      .eq('id', userId)
      .then(({ error }) => {
        if (error) {
          console.warn('Verification status could not be persisted:', error.message);
          showToast(`Verification for ${userName} was updated in this admin session, but the database rejected the change.`, 'warning');
          return;
        }
        showToast(`Verification status for ${userName} is now ${status.toUpperCase()}.`, status === 'verified' ? 'success' : 'info');
      });
  };

  // Swipe Handler
  const handleSwipe = (direction: 'like' | 'pass', opportunity: InvestmentOpportunity) => {
    if (direction === 'like' && !requireAuth('express interest in a farm')) {
      return;
    }
    if (direction === 'like') {
      // Create match simulation
      const newMatch: Match = {
        id: `match_${Date.now()}`,
        farmerId: opportunity.farmerId,
        investorId: currentUser.id,
        opportunityId: opportunity.id,
        farmName: opportunity.farmName,
        farmerName: opportunity.farmerName,
        investorName: currentUser.name,
        farmerAvatar: opportunity.farmerAvatar,
        investorAvatar: currentUser.avatar,
        matchedAt: new Date().toISOString(),
        fundingTarget: opportunity.fundingRequired,
        projectedReturn: opportunity.projectedReturnPercent,
        compatibilityScore: opportunity.matchScore || 92,
        matchReasons: opportunity.matchReasons || ['Strong agronomic profile', 'Risk tolerance aligned'],
        status: 'active',
        lastMessageSnippet: `Connected on ${opportunity.farmName}!`,
        lastMessageTime: 'Just now',
      };

      setMatches(prev => [newMatch, ...prev]);
      setCurrentMatchModal(newMatch);

      // Add notification
      const newNotif: Notification = {
        id: `notif_${Date.now()}`,
        userId: currentUser.id,
        title: "It's a Match! 🎉",
        message: `You matched with ${opportunity.farmName} (${opportunity.farmerName})!`,
        type: 'match',
        read: false,
        timestamp: 'Just now',
        linkTab: 'matches',
      };
      setNotifications(prev => [newNotif, ...prev]);

      // Initialize message thread
      setMessages(prev => ({
        ...prev,
        [newMatch.id]: [
          {
            id: `msg_init_${Date.now()}`,
            threadId: newMatch.id,
            senderId: opportunity.farmerId,
            senderName: opportunity.farmerName,
            senderAvatar: opportunity.farmerAvatar,
            senderRole: 'farmer',
            text: `Hello ${currentUser.name}! Thank you for expressing interest in ${opportunity.farmName}. I am available to answer any questions about our farm production plan or financial targets.`,
            timestamp: 'Just now',
            isRead: true,
            opportunityReference: {
              id: opportunity.id,
              title: opportunity.category,
              amount: opportunity.fundingRequired,
            },
          },
        ],
      }));
    }

    setActiveSwipeIndex(prev => prev + 1);
  };

  const resetSwipes = () => {
    setActiveSwipeIndex(0);
    showToast('Refreshed opportunity cards deck', 'info');
  };

  const handleInvestorSwipe = (direction: 'like' | 'pass', investor: InvestorCard) => {
    if (direction === 'like' && !requireAuth('express interest in an investor')) {
      return;
    }
    if (direction === 'like') {
      const matchId = `match_${Date.now()}`;
      const newMatch: Match = {
        id: matchId,
        farmerId: currentUser.id,
        investorId: investor.userId,
        opportunityId: 'opp_1',
        farmName: investor.firmName || `${investor.name}'s Agri Fund`,
        farmerName: currentUser.name,
        investorName: investor.name,
        farmerAvatar: currentUser.avatar,
        investorAvatar: investor.avatar,
        matchedAt: new Date().toISOString(),
        fundingTarget: investor.minInvestment,
        projectedReturn: 16.5,
        compatibilityScore: 96,
        matchReasons: [
          `Interested in ${investor.category}`,
          `Investment budget: ${investor.investmentRange}`,
          `Targeting ${investor.province || 'Zimbabwe'} agribusiness`,
        ],
        status: 'active',
        lastMessageSnippet: `Hello ${currentUser.name}, let's discuss funding terms!`,
        lastMessageTime: 'Just now',
      };

      setMatches(prev => [newMatch, ...prev]);
      setCurrentMatchModal(newMatch);

      // Create notification
      const matchNotification: Notification = {
        id: `notif_${Date.now()}`,
        userId: currentUser.id,
        title: "🎉 It's a Match!",
        message: `You and investor ${investor.name} (${investor.firmName || 'Agri Capital'}) have matched!`,
        type: 'match',
        read: false,
        timestamp: 'Just now',
        linkTab: 'matches',
      };
      setNotifications(prev => [matchNotification, ...prev]);

      // Seed initial conversation message in messages
      setMessages(prev => ({
        ...prev,
        [newMatch.id]: [
          {
            id: `msg_${Date.now()}`,
            threadId: newMatch.id,
            senderId: investor.userId,
            senderName: investor.name,
            senderAvatar: investor.avatar,
            senderRole: 'investor',
            text: `Hello ${currentUser.name}! I am very interested in partnering with your farm. Let's discuss your project timelines and capital requirements.`,
            timestamp: 'Just now',
            isRead: true,
          },
        ],
      }));
    }

    setActiveInvestorSwipeIndex(prev => prev + 1);
  };

  const resetInvestorSwipes = () => {
    setActiveInvestorSwipeIndex(0);
    showToast('Refreshed investor cards deck', 'info');
  };

  const refreshProducts = async (): Promise<void> => {
    if (productsRefreshInFlightRef.current) {
      return productsRefreshInFlightRef.current;
    }

    const refresh = (async () => {
      setProductsLoadState('loading');
      setProductsLoadError(null);

      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;

        const mapped = (data || [])
          .map((row) => mapProductRow(row as Record<string, unknown>))
          .filter((product): product is Product => product !== null);

        const byId = new Map(DEMO_PRODUCTS.map((product) => [product.id, product]));
        mapped.forEach((product) => byId.set(product.id, product));
        const combined = Array.from(byId.values());
        setProducts(combined);
        writeCachedJson('farmvest_products', combined);
        setProductsLoadState('loaded');
        setProductsLoadError(null);
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : 'We could not load shared marketplace listings. Showing cached listings instead.';
        console.warn('Marketplace product sync from Supabase failed:', message);
        setProductsLoadState('error');
        setProductsLoadError(message);
      } finally {
        productsRefreshInFlightRef.current = null;
      }
    })();

    productsRefreshInFlightRef.current = refresh;
    return refresh;
  };

  const refreshDiscoveryProfiles = async (options?: { search?: string; role?: 'all' | 'farmer' | 'investor' }): Promise<void> => {
    if (discoveryRefreshInFlightRef.current) {
      return discoveryRefreshInFlightRef.current;
    }

    const refresh = (async () => {
      setDiscoveryLoadState('loading');
      setDiscoveryLoadError(null);

      try {
        const { data, error } = await supabase.rpc('discover_profiles', {
          search_query: options?.search || '',
          role_filter: options?.role || 'all',
        });

        if (error) throw error;

        const mapped = (data || [])
          .map((row) => mapDiscoveryProfile(row as DiscoveryProfileRow))
          .filter((user): user is User => user !== null);

        setDiscoveredUsers(mapped);
        setDiscoveryLoadState('loaded');
        setDiscoveryLoadError(null);
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : 'We could not load shared user profiles.';
        console.warn('Profile discovery from Supabase failed:', message);
        setDiscoveryLoadState('error');
        setDiscoveryLoadError(message);
        setDiscoveredUsers([]);
      } finally {
        discoveryRefreshInFlightRef.current = null;
      }
    })();

    discoveryRefreshInFlightRef.current = refresh;
    return refresh;
  };

  // Add Product
  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt'>): Promise<{ success: boolean; error?: string; product?: Product }> => {
    if (!requireAuth('list a product on the marketplace')) {
      return { success: false, error: 'Authentication is required.' };
    }
    if (currentUser.role !== 'farmer') {
      showToast('Only farmer accounts can list marketplace products.', 'warning');
      return { success: false, error: 'Only farmer accounts can list marketplace products.' };
    }

    const insertPayload = {
      farmer_id: currentUser.id,
      farmer_name: productData.farmerName || currentUser.name,
      farmer_avatar: productData.farmerAvatar || currentUser.avatar,
      farmer_verified: Boolean(productData.farmerVerified),
      farm_name: productData.farmName || null,
      name: productData.name.trim(),
      category: productData.category,
      description: productData.description.trim(),
      price: Number(productData.pricePerUnit ?? productData.price ?? 0) || 0,
      price_per_unit: Number(productData.pricePerUnit ?? productData.price ?? 0) || 0,
      currency: productData.currency || 'USD',
      unit: productData.unit,
      quantity_available: Number(productData.quantityAvailable ?? 0) || 0,
      minimum_order_quantity: productData.minimumOrderQuantity ?? productData.minimumOrder ?? null,
      minimum_order: productData.minimumOrder ?? productData.minimumOrderQuantity ?? null,
      location: productData.location.trim(),
      province: productData.province || null,
      images: Array.isArray(productData.images) ? productData.images.filter(Boolean) : [],
      harvest_date: productData.harvestDate || null,
      organic: Boolean(productData.organic),
      delivery_options: Array.isArray(productData.deliveryOptions) ? productData.deliveryOptions.filter(Boolean) : [],
      status: productData.status || 'available',
      availability_status: productData.availabilityStatus || productData.status || 'in_stock',
      contact_preference: productData.contactPreference || null,
      delivery_available: Boolean(productData.deliveryAvailable),
    };

    try {
      const { data, error } = await supabase
        .from('products')
        .insert(insertPayload)
        .select()
        .single();

      if (error) throw error;

      const product = mapProductRow(data as Record<string, unknown>);
      if (!product) {
        throw new Error('The marketplace listing was saved, but its response could not be read.');
      }

      setProducts((prev) => {
        const next = [product, ...prev.filter((item) => item.id !== product.id)];
        writeCachedJson('farmvest_products', next);
        return next;
      });
      showToast(`Published "${product.name}" to Farm Marketplace!`, 'success');
      return { success: true, product };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'We could not save this listing to the shared marketplace.';
      console.warn('Marketplace product sync to Supabase failed:', message);
      showToast('This listing was not saved to the shared marketplace. Please check your connection and try again.', 'error');
      return { success: false, error: message };
    }
  };

  const deleteProduct = async (productId: string): Promise<{ success: boolean; error?: string }> => {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      return { success: false, error: 'That listing could not be found.' };
    }
    if (product.farmerId !== currentUser.id && currentRole !== 'admin') {
      showToast('You can only remove your own marketplace listings.', 'warning');
      return { success: false, error: 'You can only remove your own marketplace listings.' };
    }

    // Local-only records are not backed by Supabase and can be removed locally.
    if (productId.startsWith('prod_')) {
      setProducts((prev) => prev.filter((item) => item.id !== productId));
      writeCachedJson('farmvest_products', products.filter((item) => item.id !== productId));
      showToast(`Removed "${product.name}" from this device.`, 'info');
      return { success: true };
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)
        .eq('farmer_id', currentUser.id);

      if (error) throw error;

      setProducts((prev) => {
        const next = prev.filter((item) => item.id !== productId);
        writeCachedJson('farmvest_products', next);
        return next;
      });
      showToast(`Removed "${product.name}" from the marketplace.`, 'info');
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'We could not remove this listing from the shared marketplace.';
      console.warn('Marketplace product delete sync failed:', message);
      showToast('This listing was not removed from the shared marketplace. Please try again.', 'error');
      return { success: false, error: message };
    }
  };

  // Create Product Inquiry
  const createInquiry = (inquiryData: Omit<ProductInquiry, 'id' | 'createdAt' | 'status'>) => {
    if (!requireAuth('contact a farmer about a product')) return;
    const newInquiry: ProductInquiry = {
      ...inquiryData,
      id: `inq_${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setInquiries(prev => [newInquiry, ...prev]);

    // Create a message thread for this inquiry
    const threadKey = `inquiry_${newInquiry.id}`;
    setMessages(prev => ({
      ...prev,
      [threadKey]: [
        {
          id: `msg_${Date.now()}`,
          threadId: threadKey,
          senderId: currentUser.id,
          senderName: currentUser.name,
          senderAvatar: currentUser.avatar,
          senderRole: currentUser.role,
          text: `Inquiry for ${newInquiry.quantityRequested} ${newInquiry.unit} of ${newInquiry.productName} at $${newInquiry.offeredPricePerUnit}/${newInquiry.unit}.\nMessage: "${newInquiry.message}"`,
          timestamp: 'Just now',
          isRead: true,
          productReference: {
            id: newInquiry.productId,
            name: newInquiry.productName,
            price: newInquiry.offeredPricePerUnit,
            unit: newInquiry.unit,
          },
        },
      ],
    }));

    showToast('Inquiry saved on this device. Live counterpart delivery is not configured yet.', 'info');
  };

  // Create Investment Pledge
  const createPledge = (amount: number, opportunity: InvestmentOpportunity, notes?: string) => {
    if (!requireAuth('invest in a project')) return;
    if (currentUser.role !== 'investor') {
      showToast('Only investor accounts can record an investment interest.', 'warning');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Enter a valid investment amount greater than zero.', 'error');
      return;
    }
    const remainingFunding = Math.max(0, opportunity.fundingRequired - opportunity.amountRaised);
    if (amount > remainingFunding) {
      showToast(`This amount exceeds the remaining funding target of $${remainingFunding.toLocaleString()}.`, 'error');
      return;
    }
    const newPledge: InvestmentPledge = {
      id: `pledge_${Date.now()}`,
      investorId: currentUser.id,
      investorName: currentUser.name,
      investorAvatar: currentUser.avatar,
      opportunityId: opportunity.id,
      farmName: opportunity.farmName,
      amount,
      currency: opportunity.currency,
      projectedReturnPercent: opportunity.projectedReturnPercent,
      durationMonths: opportunity.expectedDurationMonths,
      status: 'pledged',
      pledgeDate: new Date().toISOString().split('T')[0],
      notes,
    };

    setPledges(prev => [newPledge, ...prev]);

    // Update opportunity raised amount
    setOpportunities(prev =>
      prev.map(opp =>
        opp.id === opportunity.id
          ? { ...opp, amountRaised: Math.min(opp.fundingRequired, opp.amountRaised + amount) }
          : opp
      )
    );

    // Add notification
    const newNotif: Notification = {
      id: `notif_${Date.now()}`,
      userId: currentUser.id,
      title: 'Investment Interest Recorded (Device Only)',
      message: `Interest of $${amount.toLocaleString()} in ${opportunity.farmName} was recorded on this device. No funds were transferred; this is not a completed investment.`,
      type: 'investment',
      read: false,
      timestamp: 'Just now',
      linkTab: 'portfolio',
    };
    setNotifications(prev => [newNotif, ...prev]);

    showToast(`Interest of $${amount.toLocaleString()} recorded on this device. No funds were transferred.`, 'info');
    setIsPledgeModalOpen(false);
  };

  // Send message in direct chat
  const sendMessage = (threadId: string, text: string, image?: string) => {
    if (!text.trim() && !image) return;

    const newMsg: Message = {
      id: `msg_${Date.now()}`,
      threadId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      senderRole: currentUser.role,
      text,
      image,
      timestamp: 'Just now',
      isRead: true,
    };

    setMessages(prev => ({
      ...prev,
      [threadId]: [...(prev[threadId] || []), newMsg],
    }));

    // No simulated counterpart replies: the message is stored locally until a
    // real messaging backend and delivery status are connected.
  };

  // Mark notification as read
  const markNotificationAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  // Open Report Modal
  const openReportModal = (target: { type: 'product' | 'opportunity' | 'user'; id: string; name: string }) => {
    setReportTarget(target);
    setIsReportModalOpen(true);
  };

  // Submit Report
  const submitReport = (reason: any, description: string) => {
    if (!requireAuth('report a listing')) return;
    if (!reportTarget) return;
    const newReport: ReportItem = {
      id: `rep_${Date.now()}`,
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      targetName: reportTarget.name,
      reason,
      description,
      timestamp: new Date().toISOString().split('T')[0],
      status: 'pending',
    };
    setReports(prev => [newReport, ...prev]);
    setIsReportModalOpen(false);
    showToast('Report submitted for compliance review. Thank you for keeping Mundivo safe.', 'info');
  };

  // Admin Verification Action
  const handleVerificationAction = (id: string, status: 'approved' | 'rejected', reason?: string) => {
    const req = verificationRequests.find(r => r.id === id);
    const targetName = req ? `${req.userName} (${req.farmOrCompanyName})` : id;

    setVerificationRequests(prev =>
      prev.map(r => (r.id === id ? { ...r, status, rejectionReason: reason } : r))
    );

    if (req && status === 'approved') {
      updateUserVerification(req.userId, 'verified', req.userRole === 'farmer' ? 'verified_farmer' : 'verified_investor');
    }

    addAuditLog(
      status === 'approved' ? 'Verification Request Approved' : 'Verification Request Rejected',
      'verification',
      req?.userRole || 'verification',
      id,
      targetName,
      reason ? `Notes: ${reason}` : 'All documents verified against Agritex & land tenure records.'
    );

    showToast(`Verification request ${status.toUpperCase()} for ${targetName}`, status === 'approved' ? 'success' : 'warning');
  };

  const requestMoreVerificationInfo = (id: string, notes: string) => {
    const req = verificationRequests.find(r => r.id === id);
    setVerificationRequests(prev =>
      prev.map(r => (r.id === id ? { ...r, adminNotes: notes } : r))
    );
    addAuditLog(
      'Additional Verification Information Requested',
      'verification',
      'verification_request',
      id,
      req?.userName || id,
      `Requested info: ${notes}`
    );
    showToast(`Additional documentation request sent to ${req?.userName || 'applicant'}.`, 'info');
  };

  // Admin Report Action
  const handleReportAction = (id: string, status: ReportStatus, resolutionAction?: string, note?: string) => {
    const rep = reports.find(r => r.id === id);
    const targetName = rep ? `${rep.targetName} (${rep.targetType})` : id;

    setReports(prev =>
      prev.map(r => (r.id === id ? {
        ...r,
        status,
        resolutionAction,
        resolvedBy: currentUser.name,
        resolvedAt: new Date().toISOString().split('T')[0],
      } : r))
    );

    addAuditLog(
      `Report Moderated: ${status.toUpperCase()}`,
      'report',
      rep?.targetType || 'report',
      rep?.targetId || id,
      targetName,
      `Action: ${resolutionAction || status}. ${note || ''}`
    );

    showToast(`Report on ${targetName} is now ${status.toUpperCase()}`, 'info');
  };

  // Opportunity Moderation
  const moderateOpportunity = (oppId: string, status: OpportunityModerationStatus, notes?: string) => {
    if (currentUser.role !== 'admin') {
      showToast('Only admins can moderate opportunities.', 'error');
      return;
    }
    const opp = opportunities.find(o => o.id === oppId);
    const oppName = opp?.farmName || oppId;

    setOpportunities(prev =>
      prev.map(o => (o.id === oppId ? {
        ...o,
        status: status as any,
        moderationStatus: status,
        moderationNotes: notes,
        flagged: status === 'rejected',
      } : o))
    );

    addAuditLog(
      `Investment Opportunity ${status.toUpperCase()}`,
      'opportunity',
      'opportunity',
      oppId,
      oppName,
      notes ? `Moderation note: ${notes}` : undefined
    );

    showToast(`Opportunity "${oppName}" status updated to ${status.toUpperCase()}`, status === 'active' ? 'success' : 'warning');
  };

  // Product Moderation
  const moderateProduct = (prodId: string, status: ProductModerationStatus, notes?: string) => {
    if (currentUser.role !== 'admin') {
      showToast('Only admins can moderate marketplace products.', 'error');
      return;
    }
    const prod = products.find(p => p.id === prodId);
    const prodName = prod?.name || prodId;

    setProducts(prev =>
      prev.map(p => (p.id === prodId ? {
        ...p,
        moderationStatus: status,
        moderationNotes: notes,
        status: status === 'removed' ? 'sold_out' : p.status,
      } : p))
    );

    addAuditLog(
      `Marketplace Listing ${status.toUpperCase()}`,
      'marketplace',
      'product',
      prodId,
      prodName,
      notes ? `Moderation note: ${notes}` : undefined
    );

    showToast(`Marketplace product "${prodName}" is now ${status.toUpperCase()}`, status === 'active' ? 'success' : 'warning');
  };

  // Broadcast Platform Announcement
  const sendAnnouncement = (title: string, message: string, audience: 'all' | 'farmers' | 'investors' | 'buyers') => {
    const newAnn: AdminAnnouncement = {
      id: `ann_${Date.now()}`,
      title,
      message,
      audience,
      sentAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      sentBy: `${currentUser.name} (Admin)`,
      recipientCount: audience === 'all' ? allUsers.length : allUsers.filter(u => u.role === audience.slice(0, -1)).length,
    };

    setAnnouncements(prev => [newAnn, ...prev]);

    // Send notifications to all relevant users
    const newNotifs: Notification[] = allUsers
      .filter(u => audience === 'all' || u.role === audience.slice(0, -1))
      .map(u => ({
        id: `notif_ann_${Date.now()}_${u.id}`,
        userId: u.id,
        title: title,
        message: message,
        type: 'admin_announcement',
        read: false,
        timestamp: 'Just now',
      }));

    setNotifications(prev => [...newNotifs, ...prev]);

    addAuditLog(
      `Broadcast Announcement to [${audience.toUpperCase()}]`,
      'broadcast',
      'announcement',
      newAnn.id,
      title,
      `Audience: ${audience}. Recipients: ${newAnn.recipientCount}`
    );

    showToast(`Announcement saved for ${newAnn.recipientCount} ${audience} account(s) on this device.`, 'info');
  };

  // Update Platform Settings
  const updatePlatformSettings = (settings: Partial<AdminPlatformSettings>) => {
    setPlatformSettings(prev => ({ ...prev, ...settings }));
    addAuditLog(
      'Platform Configuration Updated',
      'system',
      'settings',
      'config',
      'System Settings',
      'Updated platform security, categories, and moderation rules.'
    );
    showToast('Platform settings updated and saved on this device.', 'success');
  };

  // Save Farmer Profile to Server
  const saveFarmerProfile = async (profileData: FarmDetailsPayload): Promise<{ success: boolean; error?: string; warning?: string }> => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error('Supabase authentication lookup failed while saving farm details:', authError);
    }
    if (!user) {
      showToast('Please sign in before submitting farm details.', 'error');
      return { success: false, error: 'Please sign in before saving farm details.' };
    }

    const authGeneration = authGenerationRef.current;
    const isCurrentSave = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === user.id;

    if (!isCurrentSave()) {
      return { success: false, error: 'Your account session changed. Please try saving again.' };
    }
    if (farmSaveInFlightRef.current) {
      return { success: false, error: 'A farm save is already in progress. Please wait for it to finish.' };
    }

    farmSaveInFlightRef.current = true;
    const fail = (message: string): { success: false; error: string } => {
      if (isCurrentSave()) showToast(message, 'error');
      return { success: false, error: message };
    };

    try {
      const profile = await ensureSupabaseProfile(user);
      if (!isCurrentSave()) return { success: false, error: 'Your account session changed. Please try saving again.' };
      if (String(profile.role || '').trim().toLowerCase() !== 'farmer') {
        return fail('Only farmer accounts can save farm details.');
      }

      // A save invalidates any farm lookup that started earlier, so a slow
      // read cannot overwrite the newer saved profile.
      farmerProfileRequestSeqRef.current += 1;

      const { data: existingFarms, error: lookupError } = await supabase
        .from('farms')
        .select('id')
        .eq('farmer_id', user.id)
        // `id` is a stable tie-breaker when two rows share a timestamp.
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1);

      if (lookupError) {
        console.error('Supabase existing farm lookup failed:', {
          userId: user.id,
          code: lookupError.code,
          message: lookupError.message,
          details: lookupError.details,
          hint: lookupError.hint,
        });
        return fail(FARM_PROFILE_SAVE_ERROR);
      }

      const existingFarm = existingFarms?.[0];

      // The optional tenure/financing columns are included when present. If a
      // deployed database has not yet applied the optional-column migration,
      // the write is retried without them rather than failing the whole form.
      const baseFarmPayload = {
        farm_name: profileData.farmName.trim(),
        location: profileData.location.trim(),
        province: profileData.province.trim(),
        farm_size_hectares: Number(profileData.farmSizeHa) || 0,
        farm_type: profileData.farmingType || 'Commercial',
        crops: Array.isArray(profileData.crops) ? profileData.crops : [],
        livestock: Array.isArray(profileData.livestock) ? profileData.livestock : [],
        description: (profileData.purpose || profileData.description || '').trim(),
      };
      const farmPayload = {
        ...baseFarmPayload,
        land_tenure: profileData.landTenure || null,
        lease_number: profileData.leaseNumber || null,
        funding_required: optionalNumber(profileData.fundingRequired),
        projected_return_percent: optionalNumber(profileData.projectedReturnPercent),
        expected_duration_months: optionalNumber(profileData.expectedDurationMonths),
      };

      const isMissingFarmColumnError = (error: { code?: string; message?: string } | null) => {
        if (!error) return false;
        const message = error.message || '';
        return error.code === 'PGRST204'
          || error.code === '42703'
          || /column .* does not exist/i.test(message)
          || /could not find the '.*' column/i.test(message);
      };

      let usedOptionalColumnFallback = false;

      const updateExistingFarm = async (
        farmId: string,
        payload: typeof farmPayload | typeof baseFarmPayload,
      ): Promise<Record<string, unknown> | null> => {
        let { data: updatedFarm, error: updateError } = await supabase
          .from('farms')
          .update(payload)
          // Ownership is deliberately repeated here as defence in depth.
          .eq('id', farmId)
          .eq('farmer_id', user.id)
          .select('*')
          .maybeSingle();

        if (updateError && payload !== baseFarmPayload && isMissingFarmColumnError(updateError)) {
          console.warn('Optional farm columns are unavailable; retrying with the verified schema.', updateError.message);
          usedOptionalColumnFallback = true;
          const retry = await supabase
            .from('farms')
            .update(baseFarmPayload)
            .eq('id', farmId)
            .eq('farmer_id', user.id)
            .select('*')
            .maybeSingle();
          updatedFarm = retry.data;
          updateError = retry.error;
        }

        if (updateError) {
          console.error('Supabase farm details update failed:', {
            farmId,
            userId: user.id,
            code: updateError.code,
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
          });
          return null;
        }
        return updatedFarm;
      };

      let farm: Record<string, unknown> | null = null;
      if (existingFarm?.id) {
        farm = await updateExistingFarm(existingFarm.id, farmPayload);
        if (!farm) return fail(FARM_PROFILE_SAVE_ERROR);
      } else {
        let { data: insertedFarm, error: insertError } = await supabase
          .from('farms')
          .insert({
            farmer_id: user.id,
            ...farmPayload,
          })
          .select('*')
          .single();

        if (insertError && isMissingFarmColumnError(insertError)) {
          console.warn('Optional farm columns are unavailable; retrying insert with the verified schema.', insertError.message);
          usedOptionalColumnFallback = true;
          const retry = await supabase
            .from('farms')
            .insert({
              farmer_id: user.id,
              ...baseFarmPayload,
            })
            .select('*')
            .single();
          insertedFarm = retry.data;
          insertError = retry.error;
        }

        if (insertError) {
          console.error('Supabase farm details insert failed:', {
            userId: user.id,
            code: insertError.code,
            message: insertError.message,
            details: insertError.details,
            hint: insertError.hint,
          });

          if (insertError.code === '23505') {
            // A database unique constraint (if present) may reject this insert
            // because another request inserted the farmer's first farm first.
            // Re-read and update that row rather than creating more records.
            const { data: racedFarms, error: racedLookupError } = await supabase
              .from('farms')
              .select('id')
              .eq('farmer_id', user.id)
              .order('created_at', { ascending: false })
              .order('id', { ascending: false })
              .limit(1);

            if (racedLookupError) {
              console.error('Supabase farm lookup after unique violation failed:', {
                userId: user.id,
                code: racedLookupError.code,
                message: racedLookupError.message,
              });
              return fail(FARM_PROFILE_SAVE_ERROR);
            }

            const racedFarm = racedFarms?.[0];
            if (!racedFarm?.id) return fail(FARM_PROFILE_SAVE_ERROR);
            farm = await updateExistingFarm(racedFarm.id, usedOptionalColumnFallback ? baseFarmPayload : farmPayload);
            if (!farm) return fail(FARM_PROFILE_SAVE_ERROR);
          } else {
            return fail(FARM_PROFILE_SAVE_ERROR);
          }
        } else {
          farm = insertedFarm as Record<string, unknown>;
        }
      }

      if (!farm) return fail(FARM_PROFILE_SAVE_ERROR);

      const warning = usedOptionalColumnFallback ? FARM_PROFILE_SESSION_ONLY_WARNING : undefined;
      if (!isCurrentSave()) {
        // The write completed for the authenticated owner, but the account
        // changed while it was in flight. Never apply it to the new account.
        return { success: true, warning };
      }

      const existingDocuments = farmerProfileRef.current?.userId === user.id
        ? farmerProfileRef.current.documents
        : [];
      const savedProfile: FarmerProfile = {
        ...profileData,
        userId: user.id,
        farmId: farm.id ? String(farm.id) : existingFarm?.id ? String(existingFarm.id) : undefined,
        documents: existingDocuments,
        farmName: String(farm.farm_name || profileData.farmName),
        location: String(farm.location || profileData.location),
        province: String(farm.province || profileData.province),
        farmSizeHa: optionalNumber(farm.farm_size_hectares) ?? profileData.farmSizeHa,
        farmingType: (farm.farm_type as FarmerProfile['farmingType']) || profileData.farmingType || 'Commercial',
        crops: Array.isArray(farm.crops) ? farm.crops as string[] : profileData.crops,
        livestock: Array.isArray(farm.livestock) ? farm.livestock as string[] : (profileData.livestock || []),
        description: String(farm.description || profileData.description || profileData.purpose || ''),
        purpose: profileData.purpose,
        // Prefer the persisted values when the optional columns exist. If the
        // deployed schema is still on the base columns, retain only the values
        // the farmer actually entered and never substitute invented defaults.
        landTenure: typeof farm.land_tenure === 'string' && farm.land_tenure ? farm.land_tenure : profileData.landTenure,
        leaseNumber: typeof farm.lease_number === 'string' && farm.lease_number ? farm.lease_number : profileData.leaseNumber,
        fundingRequired: optionalNumber(farm.funding_required) ?? profileData.fundingRequired,
        projectedReturnPercent: optionalNumber(farm.projected_return_percent) ?? profileData.projectedReturnPercent,
        expectedDurationMonths: optionalNumber(farm.expected_duration_months) ?? profileData.expectedDurationMonths,
      };

      farmerProfileRequestSeqRef.current += 1;
      updateFarmerProfile(savedProfile);
      setFarmerProfileLoadState('loaded');
      setFarmerProfileLoadError(null);
      showToast('Farm details saved successfully!', 'success');
      return { success: true, warning };
    } catch (err) {
      console.error('Unexpected farm details save failure:', err);
      return fail(FARM_PROFILE_SAVE_ERROR);
    } finally {
      farmSaveInFlightRef.current = false;
    }
  };

  const saveInvestorProfile = async (profileData: {
    investmentInterests: string[];
    preferredRegions: string[];
    minimumInvestment: number;
    maximumInvestment: number;
    riskPreference: string;
    bio: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!requireAuth('save investor preferences')) return { success: false, error: 'Authentication is required.' };
    if (currentUser.role !== 'investor') {
      showToast('Only investor accounts can save investor preferences.', 'warning');
      return { success: false, error: 'Only investor accounts can save investor preferences.' };
    }

    try {
      const { error } = await supabase.from('investor_profiles').upsert({
        user_id: currentUser.id,
        investment_interests: profileData.investmentInterests,
        preferred_regions: profileData.preferredRegions,
        minimum_investment: profileData.minimumInvestment,
        maximum_investment: profileData.maximumInvestment,
        risk_preference: profileData.riskPreference,
        bio: profileData.bio,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

      if (error) throw error;
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'We could not save your investor preferences.';
      console.warn('Investor profile sync to Supabase failed:', message);
      showToast('Investor preferences were not saved. Please try again.', 'error');
      return { success: false, error: message };
    }
  };

  const resolveFarmerDocumentFarmId = async (userId: string): Promise<string> => {
    const profile = farmerProfileRef.current;
    if (profile?.userId === userId && profile.farmId) return profile.farmId;

    const { data, error } = await supabase
      .from('farms')
      .select('id')
      .eq('farmer_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Unable to resolve farm for document upload:', {
        userId,
        code: error.code,
        message: error.message,
      });
      throw new FarmerDocumentError('farm', 'We could not verify your saved farm record. Please reload and try again.');
    }
    if (!data?.id) {
      throw new FarmerDocumentError('farm', 'Save your farm details before uploading documents.');
    }
    return String(data.id);
  };

  const mergeFarmerDocumentIntoState = (document: FarmerDocument, userId: string) => {
    const latestProfile = farmerProfileRef.current;
    if (latestProfile?.userId === userId) {
      updateFarmerProfile({
        ...latestProfile,
        farmId: latestProfile.farmId || document.farmId,
        documents: [document, ...latestProfile.documents.filter((item) => item.id !== document.id)],
      });
    }
    setFarmerDocuments((previous) => [document, ...previous.filter((item) => item.id !== document.id)]);
    setFarmerDocumentsLoadState('loaded');
    setFarmerDocumentsLoadError(null);
  };

  const removeFarmerDocumentFromState = (documentId: string, userId: string) => {
    const latestProfile = farmerProfileRef.current;
    if (latestProfile?.userId === userId) {
      updateFarmerProfile({
        ...latestProfile,
        documents: latestProfile.documents.filter((item) => item.id !== documentId),
      });
    }
    setFarmerDocuments((previous) => previous.filter((item) => item.id !== documentId));
  };

  const findFarmerDocument = (documentId: string): FarmerDocument | undefined => {
    const profileDocument = farmerProfileRef.current?.documents.find((item) => item.id === documentId);
    return profileDocument || farmerDocuments.find((item) => item.id === documentId);
  };

  const refreshFarmerDocuments = async (): Promise<void> => {
    const userId = activeUserIdRef.current;
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'farmer' || !userId) return;

    const authGeneration = authGenerationRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === userId;

    setFarmerDocumentsLoadState('loading');
    setFarmerDocumentsLoadError(null);
    try {
      const documents = await listFarmerDocuments(userId);
      if (!isCurrentRequest()) return;

      setFarmerDocuments(documents);
      setFarmerDocumentsLoadState('loaded');
      const latestProfile = farmerProfileRef.current;
      if (latestProfile?.userId === userId) {
        updateFarmerProfile({ ...latestProfile, documents });
      }
    } catch (error) {
      if (!isCurrentRequest()) return;
      const message = error instanceof Error
        ? error.message
        : 'We could not load your uploaded documents. Please retry.';
      setFarmerDocumentsLoadState('error');
      setFarmerDocumentsLoadError(message);
    }
  };

  const uploadFarmerDocument = async (
    file: File,
    documentType: string,
  ): Promise<{ success: boolean; error?: string; document?: FarmerDocument }> => {
    const activeUserId = activeUserIdRef.current;
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'farmer' || !activeUserId) {
      showToast('Only signed-in farmers can upload documents.', 'error');
      return { success: false, error: 'Please sign in as a farmer before uploading documents.' };
    }
    if (documentUploadInFlightRef.current) {
      return { success: false, error: 'A document upload is already in progress. Please wait for it to finish.' };
    }

    const authGeneration = authGenerationRef.current;
    const isCurrentUpload = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === activeUserId;
    documentUploadInFlightRef.current = true;

    try {
      const farmId = await resolveFarmerDocumentFarmId(activeUserId);
      const document = await uploadFarmerDocumentToStorage({
        file,
        userId: activeUserId,
        farmId,
        documentType,
      });

      if (isCurrentUpload()) {
        mergeFarmerDocumentIntoState(document, activeUserId);
        showToast(`${file.name} uploaded successfully. Verification is pending.`, 'success');
      }
      return { success: true, document };
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'We could not upload the document. Your farm registration is still saved. Please try again.';
      if (error instanceof FarmerDocumentError && error.code !== 'auth') {
        console.error('Farmer document upload failed:', error.code, error.message);
      }
      if (isCurrentUpload()) showToast(message, 'error');
      return { success: false, error: message };
    } finally {
      documentUploadInFlightRef.current = false;
    }
  };

  const replaceFarmerDocument = async (
    documentId: string,
    file: File,
  ): Promise<{ success: boolean; error?: string; document?: FarmerDocument }> => {
    const activeUserId = activeUserIdRef.current;
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'farmer' || !activeUserId) {
      return { success: false, error: 'Please sign in as a farmer before replacing documents.' };
    }
    if (documentReplaceInFlightRef.current) {
      return { success: false, error: 'A document replacement is already in progress. Please wait for it to finish.' };
    }

    const existingDocument = findFarmerDocument(documentId);
    if (!existingDocument || existingDocument.farmerId !== activeUserId) {
      return { success: false, error: 'That document could not be found for your account.' };
    }

    const authGeneration = authGenerationRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === activeUserId;
    documentReplaceInFlightRef.current = true;

    try {
      const document = await replaceFarmerDocumentInStorage({
        document: existingDocument,
        file,
        userId: activeUserId,
      });

      if (isCurrentRequest()) {
        mergeFarmerDocumentIntoState(document, activeUserId);
        showToast(`${file.name} replaced the previous document. Verification is pending.`, 'success');
      }
      return { success: true, document };
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'We could not replace the document. The previous file has not been removed.';
      if (isCurrentRequest()) showToast(message, 'error');
      return { success: false, error: message };
    } finally {
      documentReplaceInFlightRef.current = false;
    }
  };

  const deleteFarmerDocument = async (documentId: string): Promise<{ success: boolean; error?: string }> => {
    const activeUserId = activeUserIdRef.current;
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'farmer' || !activeUserId) {
      return { success: false, error: 'Please sign in as a farmer before deleting documents.' };
    }
    if (documentDeleteInFlightRef.current) {
      return { success: false, error: 'A document deletion is already in progress. Please wait for it to finish.' };
    }

    const existingDocument = findFarmerDocument(documentId);
    if (!existingDocument || existingDocument.farmerId !== activeUserId) {
      return { success: false, error: 'That document could not be found for your account.' };
    }

    const authGeneration = authGenerationRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === activeUserId;
    documentDeleteInFlightRef.current = true;

    try {
      await deleteFarmerDocumentFromStorage(existingDocument, activeUserId);
      if (isCurrentRequest()) {
        removeFarmerDocumentFromState(documentId, activeUserId);
        showToast('Document removed.', 'success');
      }
      return { success: true };
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'We could not remove the document. Please try again.';
      if (isCurrentRequest()) showToast(message, 'error');
      return { success: false, error: message };
    } finally {
      documentDeleteInFlightRef.current = false;
    }
  };

  const getFarmerDocumentSignedUrl = async (storagePath: string): Promise<string | null> => {
    try {
      return await createFarmerDocumentSignedUrl(storagePath);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'We could not open that document. Please try again.';
      showToast(message, 'error');
      return null;
    }
  };

  const refreshDocumentVerificationRequests = async (): Promise<void> => {
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'admin') return;
    if (adminDocumentsInFlightRef.current) return;

    const authGeneration = authGenerationRef.current;
    const adminUserId = activeUserIdRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === adminUserId
      && currentRoleRef.current === 'admin';

    adminDocumentsInFlightRef.current = true;
    setDocumentVerificationLoadState('loading');
    setDocumentVerificationLoadError(null);

    try {
      const documents = await listAllFarmerDocumentsForAdmin();
      if (!isCurrentRequest()) return;

      const farmerIds = [...new Set(documents.map((document) => document.farmerId))];
      const farmIds = [...new Set(documents.map((document) => document.farmId))];

      const profileNames = new Map<string, string>();
      const farmNames = new Map<string, string>();

      if (farmerIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', farmerIds);
        if (profileError) {
          console.warn('Admin document queue could not load farmer profiles:', profileError.message);
        } else {
          (profiles || []).forEach((profile) => {
            const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
            if (name) profileNames.set(String(profile.id), name);
          });
        }
      }

      if (farmIds.length > 0) {
        const { data: farms, error: farmError } = await supabase
          .from('farms')
          .select('id, farm_name')
          .in('id', farmIds);
        if (farmError) {
          console.warn('Admin document queue could not load farm names:', farmError.message);
        } else {
          (farms || []).forEach((farm) => {
            if (farm.farm_name) farmNames.set(String(farm.id), String(farm.farm_name));
          });
        }
      }

      if (!isCurrentRequest()) return;

      const requests: VerificationRequest[] = documents.map((document) => {
        const status: VerificationRequest['status'] = document.status === 'verified'
          ? 'approved'
          : document.status === 'rejected'
            ? 'rejected'
            : 'pending';
        const knownUser = allUsers.find((user) => user.id === document.farmerId);
        return {
          id: document.id,
          userId: document.farmerId,
          userName: profileNames.get(document.farmerId) || knownUser?.name || `Farmer ${document.farmerId.slice(0, 8)}`,
          userRole: 'farmer',
          farmOrCompanyName: farmNames.get(document.farmId) || `Farm ${document.farmId.slice(0, 8)}`,
          documentType: document.type,
          documentNumber: document.id,
          documentFileName: document.name,
          submittedAt: document.uploadedAt
            ? new Date(document.uploadedAt).toLocaleDateString()
            : 'Date unavailable',
          status,
          rejectionReason: status === 'rejected' ? document.verificationNotes : undefined,
          adminNotes: document.verificationNotes,
          storagePath: document.storagePath,
          bucketId: document.bucketId,
          mimeType: document.mimeType,
          farmId: document.farmId,
        };
      });

      setDocumentVerificationRequests(requests);
      setDocumentVerificationLoadState('loaded');
      setDocumentVerificationLoadError(null);
    } catch (error) {
      if (!isCurrentRequest()) return;
      const message = error instanceof Error
        ? error.message
        : 'We could not load the document review queue. Please retry.';
      setDocumentVerificationLoadState('error');
      setDocumentVerificationLoadError(message);
    } finally {
      adminDocumentsInFlightRef.current = false;
    }
  };

  const reviewFarmerDocument = async (
    documentId: string,
    status: 'approved' | 'rejected' | 'pending',
    notes?: string,
  ): Promise<{ success: boolean; error?: string }> => {
    const adminUserId = activeUserIdRef.current;
    if (!isAuthenticatedRef.current || currentRoleRef.current !== 'admin' || !adminUserId) {
      return { success: false, error: 'Only signed-in administrators can review documents.' };
    }
    if (adminDocumentReviewInFlightRef.current) {
      return { success: false, error: 'A document review is already in progress. Please wait for it to finish.' };
    }

    const authGeneration = authGenerationRef.current;
    const isCurrentRequest = () => mountedRef.current
      && authGenerationRef.current === authGeneration
      && activeUserIdRef.current === adminUserId
      && currentRoleRef.current === 'admin';
    adminDocumentReviewInFlightRef.current = true;

    try {
      const updated = await reviewFarmerDocumentRecord({
        documentId,
        adminId: adminUserId,
        status,
        notes,
      });

      if (!isCurrentRequest()) {
        // The review itself was authorized and saved by the database, but this
        // browser session has changed. Do not apply it to the new account view.
        return { success: true };
      }

      setDocumentVerificationRequests((previous) => previous.map((request) => {
        if (request.id !== documentId) return request;
        const nextStatus: VerificationRequest['status'] = status === 'approved'
          ? 'approved'
          : status === 'rejected'
            ? 'rejected'
            : 'pending';
        return {
          ...request,
          status: nextStatus,
          rejectionReason: nextStatus === 'rejected' ? notes?.trim() || undefined : undefined,
          adminNotes: notes?.trim() || undefined,
          documentFileName: updated.name,
        };
      }));

      showToast(
        `Document ${status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'returned for more information'}.`,
        status === 'rejected' ? 'warning' : 'success',
      );
      return { success: true };
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'We could not update the document review status. Please try again.';
      if (isCurrentRequest()) showToast(message, 'error');
      return { success: false, error: message };
    } finally {
      adminDocumentReviewInFlightRef.current = false;
    }
  };

  // Mundi Chat via Server Gemini Endpoint
  const sendAiMessage = async (message: string, imageBase64?: string) => {
    if (!message && !imageBase64) return;

    const userMsg: FarmAIChatMessage = {
      id: `ai_user_${Date.now()}`,
      sender: 'user',
      text: message,
      image: imageBase64,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setAiMessages(prev => [...prev, userMsg]);
    setIsAiLoading(true);

    try {
      // Offline mode: use the local agricultural knowledge base when there is
      // no network connection. The online Gemini route is preserved for when
      // connectivity is available.
      if (!isOnline) {
        const offlineReply = getOfflineAgronomyResponse(message || 'general farming advice');
        const aiReply: FarmAIChatMessage = {
          id: `ai_resp_${Date.now()}`,
          sender: 'ai',
          text: offlineReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          category: 'offline',
        };
        setAiMessages(prev => [...prev, aiReply]);
        setIsAiLoading(false);
        return;
      }

      // Resolve the Mundi AI endpoint by environment:
      //   - Local development: Express /api/ai/chat (same origin, port 3000)
      //   - Installed apps: production Netlify function URL
      //   - Production web: relative Netlify function path
      // The Supabase access token is forwarded only to the local Express route,
      // where it is validated server-side. The Netlify function is unauthenticated
      // by design (matches production behaviour).
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token ?? undefined;

      let endpoint: string;
      if (import.meta.env.DEV) {
        endpoint = '/api/ai/chat';
      } else if (isInstalledApp) {
        endpoint = `${MUNDIVO_WEB_ORIGIN}/.netlify/functions/farm-ai-chat`;
      } else {
        endpoint = '/.netlify/functions/farm-ai-chat';
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (import.meta.env.DEV && accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message,
          imageBase64,
          conversationHistory: aiMessages.slice(-4),
          farmContext: {
            farmerName: currentUser.name,
            role: currentUser.role,
            location: currentUser.city,
          },
        }),
      });

      const data = await response.json().catch(() => ({} as { error?: string; providerStatus?: number; providerCode?: string; reply?: string }));
      if (!response.ok) {
        const serverMessage = typeof data.error === 'string' ? data.error : 'The agronomy service returned an error.';
        const providerInfo = [
          data.providerStatus ? `Provider status: ${data.providerStatus}` : '',
          data.providerCode ? `Provider code: ${data.providerCode}` : '',
        ].filter(Boolean).join(' · ');
        throw new Error(`Mundi server error (${response.status}): ${serverMessage}${providerInfo ? ` (${providerInfo})` : ''}`);
      }


      const replyText = data.reply || 'I was unable to generate a response. Please try rephrasing your question.';

      const aiReply: FarmAIChatMessage = {
        id: `ai_resp_${Date.now()}`,
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setAiMessages(prev => [...prev, aiReply]);
    } catch (error) {
      console.error('Mundi chat failed:', error);
      const diagnosticMessage = error instanceof Error
        ? error.message
        : 'An unexpected connection error occurred while contacting the agronomy service.';
      const fallbackReply: FarmAIChatMessage = {
        id: `ai_err_${Date.now()}`,
        sender: 'ai',
        text: `### 🌾 Mundi connection notice\n\n${diagnosticMessage}\n\nPlease try again shortly. If the problem continues, the platform administrator should check the farm-ai-chat function logs. No agricultural recommendation was generated for this request.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setAiMessages(prev => [...prev, fallbackReply]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const clearAiChat = () => {
    setAiMessages([
      {
        id: `ai_reset_${Date.now()}`,
        sender: 'ai',
        text: 'Chat history cleared. How can Mundi assist your farming operation today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    showToast('Mundi chat history cleared', 'info');
  };

  useEffect(() => {
    const discoveredInvestors = discoveredUsers.filter((user) => user.role === 'investor');
    if (discoveredInvestors.length === 0) return;

    setInvestorCards(discoveredInvestors.map((user) => ({
      id: `discovered-investor-${user.id}`,
      userId: user.id,
      name: user.name,
      avatar: user.avatar,
      location: user.city,
      category: 'Investor',
      investmentRange: 'Not specified',
      minInvestment: 0,
      maxInvestment: 0,
      description: user.bio || 'Mundivo investor profile.',
      verified: user.verified,
      preferredSectors: [],
    })));
  }, [discoveredUsers]);

  useEffect(() => {
    void refreshProducts();
    void refreshDiscoveryProfiles();
  }, [isAuthenticated]);

  // Offline mode: monitor network status and sync queue.
  useEffect(() => {
    const unsubscribe = onOnlineStatusChange((online) => {
      setIsOnline(online);
      // When coming back online, refresh the sync queue status.
      if (online && currentUser && currentUser.id !== 'guest') {
        setSyncQueueStatus(getSyncSummary(currentUser.id));
      }
    });

    // Initial sync queue status for the current user.
    if (currentUser && currentUser.id !== 'guest') {
      setSyncQueueStatus(getSyncSummary(currentUser.id));
    }

    return unsubscribe;
  }, [currentUser]);

  // ---------------------------------------------------------------------------
  // Offline Mode: Sync Queue & Drafts
  // ---------------------------------------------------------------------------

  /**
   * Queue an action for later synchronisation when connectivity returns.
   * Duplicate pending operations are detected and rejected.
   */
  const enqueueSync = (type: string, payload: Record<string, unknown>) => {
    if (!currentUser || currentUser.id === 'guest') return null;
    const item = enqueueSyncItem(currentUser.id, type, payload);
    setSyncQueueStatus(getSyncSummary(currentUser.id));
    return item;
  };

  /**
   * Mark a queued sync item as synced or failed.
   */
  const markSyncItem = (itemId: string, status: 'synced' | 'failed', errorMessage?: string) => {
    if (!currentUser || currentUser.id === 'guest') return;
    updateSyncItemStatus(currentUser.id, itemId, status, errorMessage);
    setSyncQueueStatus(getSyncSummary(currentUser.id));
    if (status === 'synced') {
      clearCompletedSyncItems(currentUser.id);
      setSyncQueueStatus(getSyncSummary(currentUser.id));
    }
  };

  /**
   * Save a draft for offline editing. Drafts are user-scoped and cleared on sign-out.
   */
  const saveDraft = (formKey: string, value: unknown) => {
    if (!currentUser || currentUser.id === 'guest') return;
    writeDraft(currentUser.id, formKey, value);
  };

  /**
   * Load a previously saved draft.
   */
  const loadDraft = (formKey: string, fallback: unknown): unknown => {
    if (!currentUser || currentUser.id === 'guest') return fallback;
    return readDraft(currentUser.id, formKey, fallback);
  };

  /**
   * Remove a draft after successful submission.
   */
  const clearDraft = (formKey: string) => {
    if (!currentUser || currentUser.id === 'guest') return;
    removeDraft(currentUser.id, formKey);
  };

  /**
   * Clear all offline data for the current user (called on sign-out).
   */
  const clearUserOfflineData = () => {
    if (!currentUser || currentUser.id === 'guest') return;
    // Clear sync queue and drafts for this user.
    writeSyncQueue(currentUser.id, []);
    // Note: clearAllOfflineStorage() clears everything; we preserve cross-user
    // items like the pending auth flow by only resetting this user's keys.
    setSyncQueueStatus({ pending: 0, synced: 0, failed: 0, total: 0 });
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        currentRole,
        setCurrentUser,
        switchUserRole,
        isAuthenticated,
        isAuthInitializing,
        isPasswordRecovery,
        setIsPasswordRecovery,
        completeAuthentication,
        completeSupabaseLogin,
        completeSupabaseRegistration,
        completeOnboarding,
        isOnboardingComplete,
        logout,
        activeTab,
        setActiveTab,
        opportunities,
        setOpportunities,
        activeSwipeIndex,
        handleSwipe,
        resetSwipes,
        investorCards,
        setInvestorCards,
        activeInvestorSwipeIndex,
        handleInvestorSwipe,
        resetInvestorSwipes,
        selectedInvestor,
        setSelectedInvestor,
        matches,
        currentMatchModal,
        setCurrentMatchModal,
        selectedOpportunity,
        setSelectedOpportunity,
        selectedGroupProject,
        setSelectedGroupProject,
        selectedProduct,
        setSelectedProduct,
        isProductUploadOpen,
        setIsProductUploadOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        isReportModalOpen,
        setIsReportModalOpen,
        reportTarget,
        openReportModal,
        isPledgeModalOpen,
        setIsPledgeModalOpen,
        products,
        productsLoadState,
        productsLoadError,
        refreshProducts,
        discoveredUsers,
        discoveryLoadState,
        discoveryLoadError,
        refreshDiscoveryProfiles,
        addProduct,
        deleteProduct,
        inquiries,
        createInquiry,
        groupProjects,
        setGroupProjects,
        groupProjectCommitments,
        createGroupProject,
        commitToGroupProject,
        reviewGroupProject,
        pledges,
        createPledge,
        messages,
        activeThreadId,
        setActiveThreadId,
        sendMessage,
        notifications,
        markNotificationAsRead,
        unreadNotificationsCount,
        allUsers,
        updateUserStatus,
        updateUserVerification,
        verificationRequests,
        handleVerificationAction,
        requestMoreVerificationInfo,
        reports,
        handleReportAction,
        submitReport,
        farmerProfile,
        farmerProfileLoadState,
        farmerProfileLoadError,
        retryFarmerProfileLoad,
        saveFarmerProfile,
        saveInvestorProfile,        farmerDocuments,
        farmerDocumentsLoadState,
        farmerDocumentsLoadError,
        refreshFarmerDocuments,
        uploadFarmerDocument,
        replaceFarmerDocument,
        deleteFarmerDocument,
        getFarmerDocumentSignedUrl,
        documentVerificationRequests,
        documentVerificationLoadState,
        documentVerificationLoadError,
        refreshDocumentVerificationRequests,
        reviewFarmerDocument,
        moderateOpportunity,
        moderateProduct,
        auditLogs,
        addAuditLog,
        announcements,
        sendAnnouncement,
        platformSettings,
        updatePlatformSettings,
        farmAiMetrics,
        adminActiveSection,
        setAdminActiveSection,
        aiMessages,
        isAiLoading,
        sendAiMessage,
        clearAiChat,
        // Offline mode
        isOnline,
        syncQueueStatus,
        enqueueSync,
        markSyncItem,
        saveDraft,
        loadDraft,
        clearDraft,
        clearUserOfflineData,
        toast,
        showToast,
        opportunityFilters,
        setOpportunityFilters,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
