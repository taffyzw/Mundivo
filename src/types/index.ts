export type UserRole = 'farmer' | 'investor' | 'buyer' | 'admin';

export type UserAccountStatus = 'active' | 'suspended' | 'flagged' | 'pending';

export type VerificationStatus = 'verified' | 'pending' | 'unverified' | 'rejected';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  country: string;
  city: string;
  avatar: string;
  bio?: string;
  verified?: boolean;
  verificationStatus?: VerificationStatus;
  status?: UserAccountStatus;
  accountStatus?: UserAccountStatus;
  flagReason?: string;
  suspendReason?: string;
  badges?: string[];
  joinedDate?: string;
  createdAt?: string;
  lastActive?: string;
  matchCount?: number;
  marketplaceListingsCount?: number;
  investmentsCount?: number;
  /** Set to true for clearly-identified demo/testing accounts. */
  demoData?: boolean;
}

export interface FarmerDocument {
  /** Present for documents backed by Supabase Storage. */
  id?: string;
  /** Authenticated farmer who owns this document. */
  farmerId?: string;
  /** Farm record this document belongs to. */
  farmId?: string;
  bucketId?: string;
  storagePath?: string;
  name: string;
  type: string;
  status: VerificationStatus;
  uploadedAt?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  url?: string;
  documentNumber?: string;
  verificationNotes?: string;
}

export interface FarmerProfile {
  userId: string;
  /** Database farm record ID, when the profile was loaded from or saved to Supabase. */
  farmId?: string;
  farmName: string;
  location: string;
  province: string;
  farmSizeHa: number;
  experienceYears: number;
  farmingType: 'Commercial' | 'Smallholder' | 'A2 Resettlement' | 'Horticulture' | 'Mixed Farming' | 'Organic' | 'Unspecified';
  crops: string[];
  livestock: string[];
  description: string;
  /**
   * Farm financing and tenure details. These are part of the farm registration
   * form, but are only optional here because older farm records may not include
   * them (and the current `farms` table does not expose dedicated columns).
   */
  landTenure?: string;
  leaseNumber?: string;
  fundingRequired?: number;
  projectedReturnPercent?: number;
  expectedDurationMonths?: number;
  purpose?: string;
  uniqueFeatures: string[];
  images: string[];
  documents: FarmerDocument[];
  totalRaised: number;
  activeOpportunitiesCount: number;
  verificationStatus?: VerificationStatus;
  status?: UserAccountStatus;
}

export interface InvestorProfile {
  userId: string;
  companyOrName: string;
  investorType: 'Individual Angel' | 'Impact Fund' | 'Agri-Venture' | 'Syndicate' | 'Diaspora Investor';
  location: string;
  experienceYears: number;
  investmentRangeMin: number;
  investmentRangeMax: number;
  preferredSectors: string[];
  preferredProvinces: string[];
  riskTolerance: RiskLevel;
  preferredDurationMonths: number;
  expectedReturnMin: number;
  totalInvested: number;
  activeInvestmentsCount: number;
  verificationStatus?: VerificationStatus;
  status?: UserAccountStatus;
}

export interface BuyerProfile {
  userId: string;
  buyerType: 'Supermarket / Retailer' | 'Food Processor / Mill' | 'Restaurant / Hotel' | 'Wholesaler' | 'Household';
  location: string;
  preferredCategories: string[];
  savedProducts: string[];
  inquiriesCount: number;
  status?: UserAccountStatus;
}

export type OpportunityModerationStatus = 'active' | 'pending_approval' | 'changes_requested' | 'rejected' | 'funded' | 'closed';

export interface InvestmentOpportunity {
  id: string;
  farmerId: string;
  farmName: string;
  farmerName: string;
  farmerAvatar: string;
  farmerVerified?: boolean;
  location: string;
  province: string;
  farmSizeHectares?: number;
  category: string;
  crops: string[];
  livestock?: string[];
  images: string[];
  fundingRequired: number;
  amountRaised: number;
  currency: string;
  purpose: string;
  expectedDurationMonths: number;
  projectedReturnPercent: number;
  riskLevel: RiskLevel;
  productionCapacity: string;
  expectedHarvest: string;
  description: string;
  productionPlan: string[];
  farmStory: string;
  financialBreakdown: { item: string; cost: number }[];
  milestones: { title: string; timeline: string; completed: boolean }[];
  verificationStatus?: VerificationStatus;
  landTenure: 'Freehold Title Deed' | '99-Year Leasehold' | 'A2 Agricultural Permit' | 'Communal Land Rights' | '99-Year Lease' | 'Title Deed' | 'A2 Offer Letter' | string;
  status: OpportunityModerationStatus | 'active' | 'funded' | 'closed';
  moderationStatus?: OpportunityModerationStatus;
  moderationNotes?: string;
  flagged?: boolean;
  flaggedReason?: string;
  submittedAt?: string;
  createdAt: string;
  matchScore?: number;
  matchReasons?: string[];
  featured?: boolean;
  /** Set to true for clearly-identified demo/testing opportunities. */
  demoData?: boolean;
}

export type GroupProjectStatus = 'DRAFT' | 'PENDING_REVIEW' | 'OPEN' | 'FULLY_FUNDED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type GroupProjectVerificationStatus = 'pending' | 'approved' | 'rejected' | 'draft';
export type GroupProjectCommitmentStatus = 'COMMITTED' | 'CANCELLED' | 'COMPLETED';

export interface GroupProject {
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
  projectPhotos?: string[];
  /** Set to true for clearly identified sample group projects. */
  demoData?: boolean;
}

export interface GroupProjectCommitment {
  id: string;
  projectId: string;
  investorId: string;
  investorName: string;
  amount: number;
  commitmentDate: string;
  status: GroupProjectCommitmentStatus;
  projectName?: string;
}

export interface InvestorCard {
  id: string;
  userId: string;
  name: string;
  firmName?: string;
  avatar: string;
  location: string;
  province?: string;
  category: string;
  investmentRange: string;
  minInvestment: number;
  maxInvestment: number;
  description: string;
  experienceYears?: number;
  preferredSectors?: string[];
  verified?: boolean;
  /** Set to true for clearly-identified demo/testing investor cards. */
  demoData?: boolean;
}

export interface Swipe {
  id: string;
  fromUserId: string;
  toOpportunityId?: string;
  toUserId?: string;
  direction: 'like' | 'pass';
  timestamp: string;
}

export interface Match {
  id: string;
  farmerId: string;
  investorId: string;
  opportunityId: string;
  farmName: string;
  farmerName: string;
  investorName: string;
  farmerAvatar: string;
  investorAvatar: string;
  matchedAt: string;
  fundingTarget: number;
  projectedReturn: number;
  compatibilityScore: number;
  matchReasons: string[];
  status: 'active' | 'invested' | 'archived';
  lastMessageSnippet?: string;
  lastMessageTime?: string;
  /** Set to true for clearly-identified demo/testing matches. */
  demoData?: boolean;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  senderRole: UserRole;
  text: string;
  timestamp: string;
  image?: string;
  attachment?: { name: string; size: string };
  isRead: boolean;
  opportunityReference?: {
    id: string;
    title: string;
    amount: number;
  };
  productReference?: {
    id: string;
    name: string;
    price: number;
    unit: string;
  };
}

export type ProductCategory = 
  | 'Grains & Cereals'
  | 'Horticulture & Vegetables'
  | 'Legumes & Oilseeds'
  | 'Fruits & Citrus'
  | 'Livestock & Poultry'
  | 'Tubers & Roots'
  | 'Crops & Grains' 
  | 'Vegetables' 
  | 'Fruits' 
  | 'Livestock' 
  | 'Poultry' 
  | 'Dairy' 
  | 'Seeds & Seedlings' 
  | 'Farm Inputs & Fodder';

export type ProductModerationStatus = 'active' | 'pending_approval' | 'rejected' | 'reported' | 'removed';

export interface Product {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerAvatar: string;
  farmerVerified?: boolean;
  farmName?: string;
  name: string;
  category: ProductCategory;
  description: string;
  price?: number;
  pricePerUnit?: number;
  currency: string;
  unit: string;
  quantityAvailable: number;
  minimumOrderQuantity?: number;
  minimumOrder?: number;
  location: string;
  province?: string;
  images: string[];
  harvestDate?: string;
  organic?: boolean;
  deliveryOptions?: string[];
  status?: 'available' | 'in_stock' | 'pre_order' | 'sold_out' | string;
  availabilityStatus?: 'in_stock' | 'pre_order' | 'sold_out' | string;
  moderationStatus?: ProductModerationStatus;
  moderationNotes?: string;
  contactPreference?: 'Chat' | 'Call' | 'WhatsApp' | string;
  deliveryAvailable?: boolean;
  isVerified?: boolean;
  reportCount?: number;
  createdAt: string;
  /** Set to true for clearly-identified demo/testing products. */
  demoData?: boolean;
}

export interface ProductInquiry {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  buyerId: string;
  buyerName: string;
  buyerRole?: string;
  farmerId: string;
  quantityRequested: number;
  offeredPricePerUnit: number;
  totalOffer?: number;
  unit: string;
  message: string;
  deliveryPreference?: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  createdAt: string;
}

export interface InvestmentPledge {
  id: string;
  investorId: string;
  investorName: string;
  investorAvatar: string;
  opportunityId: string;
  farmName: string;
  amount: number;
  currency: string;
  projectedReturnPercent: number;
  durationMonths: number;
  status: 'pledged' | 'under_review' | 'term_sheet_issued' | 'disbursed';
  pledgeDate: string;
  notes?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'match' | 'message' | 'investment' | 'inquiry' | 'verification' | 'system' | 'admin_announcement';
  read: boolean;
  timestamp: string;
  linkTab?: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  farmOrCompanyName: string;
  documentType: 'National ID' | 'Land Title / 99-Yr Lease' | 'Agritex Inspection Certificate' | 'Company Registration' | 'Tax Clearance' | '99-Year Lease' | 'Title Deed' | 'A2 Offer Letter' | 'A2 Agricultural Permit' | 'KYC / Proof of Funds' | string;
  documentNumber: string;
  documentFileName: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  adminNotes?: string;
  /** Populated for documents loaded from Supabase Storage. */
  storagePath?: string;
  bucketId?: string;
  mimeType?: string;
  farmId?: string;
}

export type ReportStatus = 'pending' | 'open' | 'investigating' | 'under_review' | 'resolved' | 'dismissed';

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'product' | 'opportunity' | 'user' | 'farmer' | 'investor' | 'message';
  targetId: string;
  targetName: string;
  reason: 'Misleading Yields' | 'Suspected Fraud' | 'Damaged/Fake Product' | 'Inappropriate Content' | 'Unresponsive Seller' | 'Unverified Land' | string;
  description: string;
  timestamp: string;
  status: ReportStatus;
  resolutionAction?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  category: 'user_management' | 'verification' | 'opportunity' | 'marketplace' | 'report' | 'system' | 'broadcast' | 'farm';
  targetType: string;
  targetId: string;
  targetName: string;
  details?: string;
  timestamp: string;
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  audience: 'all' | 'farmers' | 'investors' | 'buyers';
  sentAt: string;
  sentBy: string;
  recipientCount?: number;
}

export interface AdminPlatformSettings {
  agriculturalCategories: string[];
  marketplaceCategories: string[];
  supportedProvinces: string[];
  investmentCategories: string[];
  requireKycForInvestments: boolean;
  requireLandTenureForListing: boolean;
  requireApprovalForProducts: boolean;
  maxProjectedReturnCap: number; // e.g. 35% cap
  autoFlagSuspiciousReturns: boolean;
  platformFeePercent: number;
  maintenanceMode: boolean;
  allowPublicRegistration: boolean;
  announcementBannerEnabled: boolean;
  announcementBannerText: string;
}

export interface FarmAiMetric {
  totalConversations: number;
  totalQueries: number;
  errorRate: number;
  uptimePercent: number;
  topTopics: { topic: string; count: number; percentage: number }[];
  flaggedInteractions: {
    id: string;
    timestamp: string;
    snippet: string;
    reason: string;
    status: 'reviewed' | 'pending';
  }[];
}

export interface FarmAIChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  image?: string;
  category?: string;
}

export interface CommodityPrice {
  commodity: string;
  priceUsd: number;
  unit: string;
  trend: string;
}
