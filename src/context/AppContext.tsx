import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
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

interface AppContextType {
  currentUser: User;
  currentRole: UserRole;
  setCurrentUser: (user: User) => void;
  switchUserRole: (role: UserRole) => void;
  isAuthenticated: boolean;
  isAuthInitializing: boolean;
  isPasswordRecovery: boolean;
  setIsPasswordRecovery: (open: boolean) => void;
  completeAuthentication: (user: User, isNewUser?: boolean) => void;
  completeSupabaseLogin: (sessionUser: import('@supabase/supabase-js').User) => Promise<void>;
  completeSupabaseRegistration: (sessionUser: import('@supabase/supabase-js').User) => Promise<void>;
  completeOnboarding: () => void;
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
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  deleteProduct: (productId: string) => void;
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
  submitVerificationDoc: (docType: string, docNumber: string, fileName: string) => void;
  submitReport: (reason: any, description: string) => void;

  // Farmer Profile Management
  farmerProfile: FarmerProfile | null;
  saveFarmerProfile: (profileData: FarmDetailsPayload) => Promise<{ success: boolean; error?: string }>;
  uploadFarmerDocument: (file: File, documentType: string) => Promise<{ success: boolean; error?: string }>;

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
  
  // Farm AI Chat
  aiMessages: FarmAIChatMessage[];
  isAiLoading: boolean;
  sendAiMessage: (message: string, imageBase64?: string) => Promise<void>;
  clearAiChat: () => void;
  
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
  avatar: '/images/zimbabwe/farm-landscape.svg',
};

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

const DEFAULT_GROUP_PROJECT_IMAGE = 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=1200&auto=format&fit=crop&q=80';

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
        return JSON.parse(saved);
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
  const [activeTab, setActiveTab] = useState<string>('home');
  const [adminActiveSection, setAdminActiveSection] = useState<string>('dashboard');
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [onboardingStatus, setOnboardingStatus] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('farmvest_onboarding_status');
    return saved ? JSON.parse(saved) : Object.fromEntries(DEMO_USERS.map((user) => [user.id, true]));
  });
  
  const [opportunities, setOpportunities] = useState<InvestmentOpportunity[]>(() => {
    const saved = localStorage.getItem('farmvest_opportunities');
    return saved ? JSON.parse(saved) : DEMO_OPPORTUNITIES;
  });

  const [activeSwipeIndex, setActiveSwipeIndex] = useState<number>(0);
  const [investorCards, setInvestorCards] = useState<InvestorCard[]>(() => {
    const saved = localStorage.getItem('farmvest_investor_cards');
    return saved ? JSON.parse(saved) : DEMO_INVESTOR_CARDS;
  });
  const [activeInvestorSwipeIndex, setActiveInvestorSwipeIndex] = useState<number>(0);
  const [selectedInvestor, setSelectedInvestor] = useState<InvestorCard | null>(null);

  const [matches, setMatches] = useState<Match[]>(() => {
    const saved = localStorage.getItem('farmvest_matches');
    return saved ? JSON.parse(saved) : DEMO_MATCHES;
  });

  const [currentMatchModal, setCurrentMatchModal] = useState<Match | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<InvestmentOpportunity | null>(null);
  const [selectedGroupProject, setSelectedGroupProject] = useState<GroupProject | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [groupProjects, setGroupProjects] = useState<GroupProject[]>(() => {
    const saved = localStorage.getItem('farmvest_group_projects');
    return saved ? JSON.parse(saved) : DEMO_GROUP_PROJECTS;
  });
  const [groupProjectCommitments, setGroupProjectCommitments] = useState<GroupProjectCommitment[]>(() => {
    const saved = localStorage.getItem('farmvest_group_project_commitments');
    return saved ? JSON.parse(saved) : DEMO_GROUP_PROJECT_COMMITMENTS;
  });
  const [isProductUploadOpen, setIsProductUploadOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'product' | 'opportunity' | 'user'; id: string; name: string } | null>(null);
  const [isPledgeModalOpen, setIsPledgeModalOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('farmvest_products');
    return saved ? JSON.parse(saved) : DEMO_PRODUCTS;
  });

  const [inquiries, setInquiries] = useState<ProductInquiry[]>(() => {
    const saved = localStorage.getItem('farmvest_inquiries');
    return saved ? JSON.parse(saved) : [];
  });

  const [pledges, setPledges] = useState<InvestmentPledge[]>(() => {
    const saved = localStorage.getItem('farmvest_pledges');
    return saved ? JSON.parse(saved) : [
      {
        id: 'pledge_init_1',
        investorId: 'user_investor_1',
        investorName: 'Simba Makoni',
        investorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80',
        opportunityId: 'opp_1',
        farmName: 'Green Valley Commercial Farm',
        amount: 5000,
        currency: 'USD',
        projectedReturnPercent: 17.5,
        durationMonths: 10,
        status: 'pledged',
        pledgeDate: '2024-10-22',
        notes: 'Targeting Summer Maize input financing round.',
      }
    ];
  });

  const [messages, setMessages] = useState<Record<string, Message[]>>(() => {
    const saved = localStorage.getItem('farmvest_messages');
    return saved ? JSON.parse(saved) : DEMO_MESSAGES;
  });

  const [activeThreadId, setActiveThreadId] = useState<string | null>('match_1');

  const [notifications, setNotifications] = useState<Notification[]>(() => {
    const saved = localStorage.getItem('farmvest_notifications');
    return saved ? JSON.parse(saved) : DEMO_NOTIFICATIONS;
  });

  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>(() => {
    const saved = localStorage.getItem('farmvest_verifications');
    return saved ? JSON.parse(saved) : DEMO_VERIFICATION_REQUESTS;
  });

  const [reports, setReports] = useState<ReportItem[]>(() => {
    const saved = localStorage.getItem('farmvest_reports');
    return saved ? JSON.parse(saved) : DEMO_REPORTS;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('farmvest_audit_logs');
    return saved ? JSON.parse(saved) : DEMO_AUDIT_LOGS;
  });

  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>(() => {
    const saved = localStorage.getItem('farmvest_announcements');
    return saved ? JSON.parse(saved) : DEMO_ANNOUNCEMENTS;
  });

  const [platformSettings, setPlatformSettings] = useState<AdminPlatformSettings>(() => {
    const saved = localStorage.getItem('farmvest_settings');
    return saved ? JSON.parse(saved) : DEFAULT_PLATFORM_SETTINGS;
  });

  const [farmAiMetrics] = useState<FarmAiMetric>(DEMO_FARM_AI_METRICS);

  // Filter state for discovery
  const [opportunityFilters, setOpportunityFilters] = useState({
    sector: 'All',
    province: 'All',
    risk: 'All',
    minReturn: 0,
  });

  // Farm AI State
  const [aiMessages, setAiMessages] = useState<FarmAIChatMessage[]>([
    {
      id: 'ai_welcome',
      sender: 'ai',
      text: `Hello! I am **Farm AI**, your intelligent agricultural advisor for Zimbabwean and African farming operations.\n\nI can assist you with:\n- **Crop Agronomy & Fertilizer Schedules** (Maize, Wheat, Soybeans, Veggies)\n- **Pest & Disease Diagnosis** (Fall armyworm, blight, chlorosis)\n- **Livestock Health & Feed Formulation** (Cattle, Broilers, Layers, Goats)\n- **Solar Drip Irrigation & Soil pH Correction**\n- **Agri-Business Financial Planning & Cost of Production**\n\n*What would you like to ask or inspect today?*`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Toast handler
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Gate a write/action for visitors: open the sign-in modal instead of silently
  // performing the action as the anonymous guest user. Returns true when authenticated.
  const requireAuth = (actionDescription = 'complete this action'): boolean => {
    if (isAuthenticated) return true;
    setIsAuthModalOpen(true);
    showToast(`Please sign in to ${actionDescription}.`, 'info');
    return false;
  };

  const createSupabaseProfile = async (sessionUser: import('@supabase/supabase-js').User): Promise<void> => {
    const requestedRole = sessionUser.user_metadata?.role;
    const role: UserRole = requestedRole === 'investor'
      ? 'investor'
      : requestedRole === 'farmer'
        ? 'farmer'
        : currentRole === 'investor' || currentRole === 'farmer'
          ? currentRole
          : 'farmer';
    const metadataFirstName = String(sessionUser.user_metadata?.first_name || '').trim();
    const metadataLastName = String(sessionUser.user_metadata?.last_name || '').trim();
    const metadataFullName = String(sessionUser.user_metadata?.full_name || '').trim();
    const emailLocalPart = (sessionUser.email || '').split('@')[0].replace(/[._-]+/g, ' ').trim();
    const fullNameParts = metadataFullName.split(/\s+/).filter(Boolean);
    const firstName = (metadataFirstName || fullNameParts[0] || emailLocalPart || 'Farnivo').trim();
    const lastName = (
      metadataLastName ||
      fullNameParts.slice(1).join(' ') ||
      (role === 'investor' ? 'Investor' : 'Farmer')
    ).trim();
    const { error } = await supabase.from('profiles').upsert({
      id: sessionUser.id,
      role,
      first_name: firstName,
      last_name: lastName,
      onboarding_completed: false,
      is_active: true,
    }, { onConflict: 'id' });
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
      return profile;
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

  const loadSupabaseUser = async (sessionUser: import('@supabase/supabase-js').User, isNewUser = false) => {
    const profile = await ensureSupabaseProfile(sessionUser);

    const role: UserRole = profile.role === 'admin' || profile.role === 'investor' || profile.role === 'buyer'
      ? profile.role
      : 'farmer';
    const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || sessionUser.user_metadata?.name || sessionUser.email || 'Farnivo user';
    const user: User = {
      id: sessionUser.id,
      name,
      email: sessionUser.email || '',
      phone: '',
      role,
      country: 'Zimbabwe',
      city: 'Zimbabwe',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1B4332&color=fff&bold=true`,
      bio: role === 'farmer' ? 'Zimbabwean farmer on Farnivo.' : 'Investor supporting Zimbabwean agriculture.',
      verified: false,
      verificationStatus: 'pending',
      status: profile.is_active === false ? 'suspended' : 'active',
      accountStatus: profile.is_active === false ? 'suspended' : 'active',
      createdAt: sessionUser.created_at,
    };
    setOnboardingStatus((previous) => ({ ...previous, [user.id]: Boolean(profile.onboarding_completed) }));
    completeAuthentication(user, isNewUser || !profile.onboarding_completed);
  };

  const completeSupabaseRegistration = async (sessionUser: import('@supabase/supabase-js').User) => {
    await loadSupabaseUser(sessionUser, true);
  };

  const completeSupabaseLogin = async (sessionUser: import('@supabase/supabase-js').User) => {
    await loadSupabaseUser(sessionUser);
  };

  // Restore the Supabase-managed session; credentials and tokens are never handled by the app.
  useEffect(() => {
    let active = true;

    // Password-recovery links land here as /?code=...&type=recovery. supabase-js
    // strips the one-time `code` after exchanging it but keeps `type=recovery`,
    // and its PASSWORD_RECOVERY event can fire before this effect subscribes
    // (the client auto-initializes at module load). Detect the flow from the URL
    // so the "Set new password" form always opens.
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const flowType = params.get('type') ?? new URLSearchParams(window.location.hash.slice(1)).get('type');
      if (flowType === 'recovery') {
        setIsPasswordRecovery(true);
        setIsAuthModalOpen(true);
      }
    }

    const syncSession = async (session: import('@supabase/supabase-js').Session | null) => {
      if (!active) return;
      if (!session) {
        setCurrentUser(GUEST_USER);
        setCurrentRole('farmer');
        setIsAuthenticated(false);
        setFarmerProfile(null);
        return;
      }
      await loadSupabaseUser(session.user);
    };
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      // INITIAL_SESSION also covers the session Supabase creates after an
      // email-confirmation redirect, before the app has rendered its routes.
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setIsAuthModalOpen(true);
      }
      if (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION' || session) {
        setTimeout(() => {
          void syncSession(session).catch((error) => console.warn('Unable to synchronize Supabase session:', error));
        }, 0);
      }
    });
    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      await syncSession(data.session);
    };
    void restoreSession().catch((error) => console.warn('Unable to restore Supabase session:', error))
      .finally(() => { if (active) setIsAuthInitializing(false); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !currentUser.id || currentUser.id === 'guest') return;

    // Authenticated users read the group projects their role is permitted to
    // see directly from Supabase (RLS constrains the rows per role). The
    // legacy /api/group-projects endpoint does not exist on the static Netlify
    // deployment, so server-based syncing can never run in production.
    const syncGroupProjects = async () => {
      try {
        const { data: rows, error } = await supabase
          .from('group_projects')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw error;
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
        console.warn('Unable to sync group projects from Supabase:', error);
      }
    };

    void syncGroupProjects();
  }, [isAuthenticated, currentUser.id]);

  const isOnboardingComplete = (userId = currentUser.id) =>
    Boolean(onboardingStatus[userId]);

  const completeAuthentication = (user: User, isNewUser = false) => {
    const status = isNewUser ? false : Boolean(onboardingStatus[user.id]);
    setFarmerProfile(null);
    setCurrentUser(user);
    setCurrentRole(user.role);
    setIsAuthenticated(true);
    setAllUsers(prev => prev.some(existing => existing.id === user.id) ? prev : [...prev, user]);
    setActiveTab(status ? (user.role === 'farmer' ? 'farmer-dashboard' : 'investor-dashboard') : `onboarding-${user.role}`);
  };

  const completeOnboarding = () => {
    setOnboardingStatus(prev => ({ ...prev, [currentUser.id]: true }));
    // Persist to Supabase so the onboarded state survives a browser refresh.
    void supabase
      .from('profiles')
      .upsert({ id: currentUser.id, onboarding_completed: true }, { onConflict: 'id' })
      .then(({ error }) => {
        if (error) {
          console.warn('Unable to persist onboarding status to Supabase:', error.message);
        }
      });
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } finally {
      // These records are account-sensitive and must not survive a shared-device logout.
      [
        'farmvest_messages',
        'farmvest_pledges',
        'farmvest_inquiries',
        'farmvest_group_project_commitments',
        'farmvest_verifications',
        'farmvest_reports',
        'farmvest_audit_logs',
      ].forEach((key) => localStorage.removeItem(key));
      setMessages({});
      setPledges([]);
      setInquiries([]);
      setGroupProjectCommitments([]);
      setVerificationRequests([]);
      setReports([]);
      setAuditLogs([]);
      setCurrentUser(GUEST_USER);
      setCurrentRole('farmer');
      setIsAuthenticated(false);
      setFarmerProfile(null);
      setActiveTab('home');
      showToast('You have been signed out securely.', 'info');
    }
  };

  useEffect(() => {
    localStorage.setItem('farmvest_opportunities', JSON.stringify(opportunities));
  }, [opportunities]);

  useEffect(() => {
    localStorage.setItem('farmvest_group_projects', JSON.stringify(groupProjects));
  }, [groupProjects]);

  useEffect(() => {
    localStorage.setItem('farmvest_group_project_commitments', JSON.stringify(groupProjectCommitments));
  }, [groupProjectCommitments]);

  useEffect(() => {
    localStorage.setItem('farmvest_investor_cards', JSON.stringify(investorCards));
  }, [investorCards]);

  useEffect(() => {
    localStorage.setItem('farmvest_matches', JSON.stringify(matches));
  }, [matches]);

  useEffect(() => {
    localStorage.setItem('farmvest_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('farmvest_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('farmvest_pledges', JSON.stringify(pledges));
  }, [pledges]);

  useEffect(() => {
    localStorage.setItem('farmvest_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('farmvest_verifications', JSON.stringify(verificationRequests));
  }, [verificationRequests]);

  useEffect(() => {
    localStorage.setItem('farmvest_reports', JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem('farmvest_users_db', JSON.stringify(allUsers));
  }, [allUsers]);

  useEffect(() => {
    localStorage.setItem('farmvest_onboarding_status', JSON.stringify(onboardingStatus));
  }, [onboardingStatus]);

  useEffect(() => {
    localStorage.setItem('farmvest_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('farmvest_announcements', JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem('farmvest_settings', JSON.stringify(platformSettings));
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
      if (profile.role !== 'farmer') {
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
      if (profile.role !== 'investor') {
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

    showToast(`User ${userName} is now ${status.toUpperCase()}`, status === 'suspended' ? 'warning' : 'success');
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

    showToast(`Verification status for ${userName} set to ${status}`, 'success');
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

  // Add Product
  const addProduct = (productData: Omit<Product, 'id' | 'createdAt'>) => {
    if (!requireAuth('list a product on the marketplace')) return;
    if (currentUser.role !== 'farmer') {
      showToast('Only farmer accounts can list marketplace products.', 'warning');
      return;
    }
    const newProduct: Product = {
      ...productData,
      id: `prod_${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setProducts(prev => [newProduct, ...prev]);
    showToast(`Published "${newProduct.name}" to Farm Marketplace!`, 'success');

    // Best-effort persistence to the Supabase `products` table. A failure
    // (missing grant, offline, or RLS) never blocks the farmer from listing —
    // the record simply remains device-local until server sync is available.
    void supabase
      .from('products')
      .insert({
        farmer_id: currentUser.id,
        name: newProduct.name,
        category: newProduct.category,
        price: Number(newProduct.pricePerUnit ?? newProduct.price ?? 0) || 0,
        unit: newProduct.unit,
        quantity: Number(newProduct.quantityAvailable ?? 0) || 0,
        description: newProduct.description || '',
        image_url: newProduct.images && newProduct.images.length > 0 ? newProduct.images[0] : null,
      })
      .then(({ error }) => {
        if (error) {
          console.warn('Marketplace product sync to Supabase failed:', error.message);
          showToast('This listing is saved on this device only — server sync is unavailable right now.', 'info');
        }
      });
  };

  const deleteProduct = (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product || product.farmerId !== currentUser.id) return;
    setProducts((prev) => prev.filter((item) => item.id !== productId));
    showToast(`Removed "${product.name}" from the marketplace.`, 'info');

    // Best-effort mirror of the deletion; failures never resurrect the local listing.
    void supabase
      .from('products')
      .delete()
      .eq('id', productId)
      .eq('farmer_id', currentUser.id)
      .then(({ error }) => {
        if (error) console.warn('Marketplace product delete sync failed:', error.message);
      });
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

    // Simulated farmer response after 2 seconds
    setTimeout(() => {
      setMessages(prev => {
        const existing = prev[threadKey] || [];
        return {
          ...prev,
          [threadKey]: [
            ...existing,
            {
              id: `msg_reply_${Date.now()}`,
              threadId: threadKey,
              senderId: inquiryData.farmerId,
              senderName: 'Farmer Support',
              senderAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
              senderRole: 'farmer',
              text: `Greetings ${currentUser.name}! Thank you for your inquiry for ${newInquiry.productName}. We have verified stock and can arrange dispatch as requested.`,
              timestamp: 'Just now',
              isRead: false,
            },
          ],
        };
      });
    }, 2000);

    showToast('Inquiry sent to farmer! Check messages for updates.', 'success');
  };

  // Create Investment Pledge
  const createPledge = (amount: number, opportunity: InvestmentOpportunity, notes?: string) => {
    if (!requireAuth('invest in a project')) return;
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
      title: 'Investment Pledge Recorded 📈',
      message: `Pledged $${amount.toLocaleString()} into ${opportunity.farmName} (${opportunity.projectedReturnPercent}% Projected Return).`,
      type: 'investment',
      read: false,
      timestamp: 'Just now',
      linkTab: 'portfolio',
    };
    setNotifications(prev => [newNotif, ...prev]);

    showToast(`Pledged $${amount.toLocaleString()} into ${opportunity.farmName}!`, 'success');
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

    // Simulated contextual reply
    setTimeout(() => {
      setMessages(prev => {
        const existing = prev[threadId] || [];
        const isFarmerSender = currentUser.role === 'farmer';
        const partnerName = isFarmerSender ? 'Simba Makoni' : 'Tendai Moyo';
        const partnerRole = isFarmerSender ? 'investor' : 'farmer';
        const partnerAvatar = isFarmerSender
          ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80';

        const replyOptions = [
          `Thanks for your message! We are aligning our timeline and will follow up with the next operational update.`,
          `Understood. Our farm records and logistics are in order. Let's stay in touch as the harvest milestone approaches.`,
          `Great question! We adhere strictly to verified Agritex soil protocols and transparent accounting.`,
        ];
        const randomReply = replyOptions[Math.floor(Math.random() * replyOptions.length)];

        return {
          ...prev,
          [threadId]: [
            ...existing,
            {
              id: `msg_sim_${Date.now()}`,
              threadId,
              senderId: 'partner_id',
              senderName: partnerName,
              senderAvatar: partnerAvatar,
              senderRole: partnerRole as UserRole,
              text: randomReply,
              timestamp: 'Just now',
              isRead: false,
            },
          ],
        };
      });
    }, 1800);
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
    showToast('Report submitted for compliance review. Thank you for keeping Farnivo safe.', 'info');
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
      recipientCount: audience === 'all' ? allUsers.length : allUsers.filter(u => u.role === audience.slice(0, -1)).length || 20,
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

    showToast(`Broadcast sent to ${newAnn.recipientCount} ${audience} recipients!`, 'success');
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
    showToast('Platform settings updated and saved successfully!', 'success');
  };

  // User submits verification doc
  const submitVerificationDoc = (docType: string, docNumber: string, fileName: string) => {
    const newReq: VerificationRequest = {
      id: `ver_${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      farmOrCompanyName: currentUser.name + ' Operations',
      documentType: docType as any,
      documentNumber: docNumber,
      documentFileName: fileName || 'verification_document.pdf',
      submittedAt: new Date().toISOString().split('T')[0],
      status: 'pending',
    };
    setVerificationRequests(prev => [newReq, ...prev]);
    showToast('Verification documents submitted. Approval takes 24–48 hours.', 'info');
  };

  // Save Farmer Profile to Server
  const saveFarmerProfile = async (profileData: FarmDetailsPayload): Promise<{ success: boolean; error?: string }> => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) {
      console.error('Supabase authentication lookup failed while saving farm details:', authError);
    }
    if (!user) {
      showToast('Please sign in before submitting farm details.', 'error');
      return { success: false, error: 'Not authenticated' };
    }

    try {
      const profile = await ensureSupabaseProfile(user);
      if (profile.role !== 'farmer') {
        showToast('Only farmer accounts can save farm details.', 'error');
        return { success: false, error: 'Authenticated user is not a farmer' };
      }

      const { data: existingFarms, error: lookupError } = await supabase
        .from('farms')
        .select('id')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (lookupError) {
        console.error('Supabase existing farm lookup failed:', lookupError);
        showToast(lookupError.message || 'Failed to check existing farm details', 'error');
        return { success: false, error: lookupError.message || 'Failed to check existing farm details' };
      }

      const existingFarm = existingFarms?.[0];

      // Only write columns that exist on the Supabase `farms` table. The
      // financial/tenure fields (land tenure, lease number, funding required,
      // projected return, expected duration) have no database column yet, so
      // they stay in the in-session profile record instead of being sent to
      // Supabase (sending them would make the whole upsert fail with
      // PGRST204 "column does not exist").
      const farmPayload = {
        farm_name: profileData.farmName.trim(),
        location: profileData.location.trim(),
        province: profileData.province.trim(),
        farm_size_hectares: Number(profileData.farmSizeHa) || 0,
        farm_type: profileData.farmingType || 'Commercial',
        crops: Array.isArray(profileData.crops) ? profileData.crops : [],
        livestock: Array.isArray(profileData.livestock) ? profileData.livestock : [],
        description: (profileData.purpose || profileData.description || '').trim(),
      };

      let farm;
      if (existingFarm?.id) {
        const { data: updatedFarm, error: updateError } = await supabase
          .from('farms')
          .update(farmPayload)
          .eq('id', existingFarm.id)
          .select('*')
          .single();

        if (updateError) {
          console.error('Supabase farm details update failed:', {
            farmId: existingFarm.id,
            userId: user.id,
            code: updateError.code,
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
          });
          showToast(updateError.message || 'Failed to update farm details', 'error');
          return { success: false, error: updateError.message || 'Failed to update farm details' };
        }
        farm = updatedFarm;
      } else {
        const { data: insertedFarm, error: insertError } = await supabase
          .from('farms')
          .insert({
            farmer_id: user.id,
            ...farmPayload,
          })
          .select('*')
          .single();

        if (insertError) {
          console.error('Supabase farm details insert failed:', {
            userId: user.id,
            code: insertError.code,
            message: insertError.message,
            details: insertError.details,
            hint: insertError.hint,
          });
          showToast(insertError.message || 'Failed to save farm details', 'error');
          return { success: false, error: insertError.message || 'Failed to save farm details' };
        }
        farm = insertedFarm;
      }

      const savedProfile: FarmerProfile = {
        ...profileData,
        userId: user.id,
        farmName: farm.farm_name,
        location: farm.location,
        province: farm.province,
        farmSizeHa: Number(farm.farm_size_hectares ?? profileData.farmSizeHa),
        farmingType: (farm.farm_type as any) || profileData.farmingType || 'Commercial',
        crops: Array.isArray(farm.crops) ? farm.crops : profileData.crops,
        livestock: Array.isArray(farm.livestock) ? farm.livestock : (profileData.livestock || []),
        description: farm.description || profileData.description || profileData.purpose || '',
        purpose: profileData.purpose,
        landTenure: farm.land_tenure || profileData.landTenure || '99-Year Lease',
        leaseNumber: farm.lease_number || profileData.leaseNumber || '',
        fundingRequired: Number((farm.funding_required ?? profileData.fundingRequired) || 0),
        projectedReturnPercent: Number((farm.projected_return_percent ?? profileData.projectedReturnPercent) || 0),
        expectedDurationMonths: Number((farm.expected_duration_months ?? profileData.expectedDurationMonths) || 0),
      } as FarmerProfile;
      setFarmerProfile(savedProfile);
      showToast('Farm details saved successfully!', 'success');
      return { success: true };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unable to save farm details';
      console.error('Unexpected farm details save failure:', err);
      showToast(errorMsg, 'error');
      return { success: false, error: errorMsg };
    }
  };

  // Upload Farmer Document to Server
  const uploadFarmerDocument = async (file: File, documentType: string): Promise<{ success: boolean; error?: string }> => {
    if (!isAuthenticated || currentRole !== 'farmer') {
      showToast('Only signed-in farmers can upload documents.', 'error');
      return { success: false, error: 'Not authenticated as farmer' };
    }

    if (!farmerProfile) {
      showToast('Save farm details before uploading documents.', 'warning');
      return { success: false, error: 'Farm profile not saved' };
    }

    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('documentType', documentType);

      const response = await fetch('/api/farmer/document', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      let data: Record<string, unknown> = {};
      try {
        data = await response.json();
      } catch {
        // Static deployments (Netlify) serve the SPA fallback (index.html)
        // for unknown /api paths, which cannot be a successful upload.
        throw new Error('Document upload is not available on this deployment yet. Your farm details are still saved.');
      }

      if (!response.ok) {
        const errorMsg = typeof data.error === 'string' ? data.error : 'Failed to upload document';
        showToast(errorMsg, 'error');
        return { success: false, error: errorMsg };
      }

      setFarmerProfile(data.profile as FarmerProfile);
      showToast(`${file.name} uploaded successfully!`, 'success');
      return { success: true };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Network error uploading document';
      showToast(errorMsg, 'error');
      return { success: false, error: errorMsg };
    }
  };

  // Fetch Farmer Profile on Auth
  useEffect(() => {
    if (!isAuthenticated || currentRole !== 'farmer') return;

    let cancelled = false;

    void supabase.auth.getUser().then(async ({ data: { user }, error }) => {
      if (cancelled) return;
      if (error) {
        console.error('Supabase authentication lookup failed while loading farm details:', error);
        return;
      }
      if (!user) return;

      const { data: farm, error: farmError } = await supabase
        .from('farms')
        .select('*')
        .eq('farmer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;

      if (farmError) {
        console.error('Supabase farm details load failed:', farmError);
        showToast('Unable to load saved farm details.', 'error');
        return;
      }
      if (farm) {
        setFarmerProfile({
          userId: user.id,
          farmName: farm.farm_name || '',
          location: farm.location || '',
          province: farm.province || '',
          farmSizeHa: Number(farm.farm_size_hectares || 0),
          landTenure: farm.land_tenure || '99-Year Lease',
          leaseNumber: farm.lease_number || '',
          crops: Array.isArray(farm.crops) ? farm.crops : [],
          fundingRequired: Number(farm.funding_required) || 0,
          projectedReturnPercent: Number(farm.projected_return_percent) || 0,
          expectedDurationMonths: Number(farm.expected_duration_months) || 0,
          purpose: farm.description || '',
          experienceYears: 0,
          farmingType: (farm.farm_type as any) || 'Commercial',
          livestock: Array.isArray(farm.livestock) ? farm.livestock : [],
          description: farm.description || '',
          uniqueFeatures: [],
          images: [],
          documents: [],
          totalRaised: 0,
          activeOpportunitiesCount: 0,
        });
      }
    });

    return () => { cancelled = true; };
  }, [isAuthenticated, currentRole]);

  // Farm AI Chat via Server Gemini Endpoint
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
      // The Vite dev server serves /api/ai/chat, but the static Netlify
      // deployment has no server. When running on Netlify, call the
      // farm-ai-chat serverless function instead; any failure falls through
      // to the standard guidance below.
      const isNetlifyHost = typeof window !== 'undefined' && /(^|\.)netlify\.app$/i.test(window.location.hostname);
      const endpoint = isNetlifyHost ? '/.netlify/functions/farm-ai-chat' : '/api/ai/chat';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      const replyText = data.reply || 'I was unable to generate a response. Please try rephrasing your question.';

      const aiReply: FarmAIChatMessage = {
        id: `ai_resp_${Date.now()}`,
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setAiMessages(prev => [...prev, aiReply]);
    } catch (error) {
      console.error('Farm AI chat failed:', error);
      const fallbackReply: FarmAIChatMessage = {
        id: `ai_err_${Date.now()}`,
        sender: 'ai',
        text: `### 🌾 Farm AI Notice\n\nI encountered a network delay while connecting to the agronomy server. However, here is our standard guidance:\n\n1. Ensure continuous crop scouting for foliar pests (Fall armyworm, red spider mites).\n2. Verify soil moisture at 10-15cm root depth before fertilizer top-dressing.\n3. Consult your local Agritex officer or contact verified farmers in the Farm Market for certified inputs.`,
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
        text: 'Chat history cleared. How can Farm AI assist your farming operation today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    showToast('Farm AI chat history cleared', 'info');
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
        submitVerificationDoc,
        submitReport,
        farmerProfile,
        saveFarmerProfile,
        uploadFarmerDocument,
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
