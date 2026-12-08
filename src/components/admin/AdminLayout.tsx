import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  FileCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sprout,
  Tractor,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppSidebar, type SidebarItem } from '../layout/AppSidebar';
import { TopBar } from '../layout/TopBar';
import { AdminAccessGuard } from './AdminAccessGuard';
import { AdminOverview } from './AdminOverview';
import { AdminUserManagement } from './AdminUserManagement';
import { AdminFarmerManagement } from './AdminFarmerManagement';
import { AdminInvestorManagement } from './AdminInvestorManagement';
import { AdminFarmVerification } from './AdminFarmVerification';
import { AdminInvestmentModeration } from './AdminInvestmentModeration';
import { AdminGroupProjectReview } from './AdminGroupProjectReview';
import { AdminMarketplaceManagement } from './AdminMarketplaceManagement';
import { AdminReports } from './AdminReports';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminNotifications } from './AdminNotifications';
import { AdminFarmAiMonitoring } from './AdminFarmAiMonitoring';
import { AdminAuditLogs } from './AdminAuditLogs';
import { AdminSettings } from './AdminSettings';

export const AdminLayout: React.FC = () => {
  const {
    currentRole,
    currentUser,
    logout,
    setActiveTab,
    verificationRequests,
    reports,
    opportunities,
    products,
    adminActiveSection,
    setAdminActiveSection,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (currentRole !== 'admin') {
    return <AdminAccessGuard />;
  }

  const pendingVerificationsCount = verificationRequests.filter((v) => v.status === 'pending').length;
  const pendingReportsCount = reports.filter((r) => r.status === 'pending' || r.status === 'open').length;
  const pendingOppsCount = opportunities.filter((o) => (o as any).moderationStatus === 'pending_approval' || o.status === 'pending_approval').length;
  const pendingProdsCount = products.filter((p) => p.moderationStatus === 'pending_approval').length;

  const navItems: SidebarItem[] = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, group: 'Operations' },
    { id: 'users', label: 'User Directory', icon: Users, group: 'Operations' },
    { id: 'farmers', label: 'Farmers & Estates', icon: Tractor, group: 'Operations' },
    { id: 'investors', label: 'Investors & Funds', icon: Briefcase, group: 'Operations' },
    { id: 'farms', label: 'Land & Tenure Hub', icon: FileCheck, badge: pendingVerificationsCount || null, group: 'Operations' },
    { id: 'verification', label: 'Verification Center', icon: Shield, badge: pendingVerificationsCount || null, group: 'Operations' },
    { id: 'investments', label: 'Opportunity Review', icon: TrendingUp, badge: pendingOppsCount || null, group: 'Operations' },
    { id: 'group-projects-review', label: 'Group Project Review', icon: Shield, group: 'Operations' },
    { id: 'marketplace', label: 'Market Produce', icon: ShoppingBag, badge: pendingProdsCount || null, group: 'Operations' },
    { id: 'reports', label: 'Disputes & Reports', icon: ShieldAlert, badge: pendingReportsCount || null, alert: pendingReportsCount > 0, group: 'Governance' },
    { id: 'analytics', label: 'Growth Analytics', icon: BarChart3, group: 'Governance' },
    { id: 'notifications', label: 'Platform Broadcasts', icon: Bell, group: 'Governance' },
    { id: 'ai', label: 'Mundi Monitoring', icon: Bot, group: 'Governance' },
    { id: 'audit', label: 'Security Audit Logs', icon: Activity, group: 'Governance' },
    { id: 'settings', label: 'Platform Settings', icon: Settings, group: 'Governance' },
  ];

  const renderActiveSection = () => {
    switch (adminActiveSection) {
      case 'dashboard':
        return <AdminOverview onNavigateSection={setAdminActiveSection} />;
      case 'users':
        return <AdminUserManagement />;
      case 'farmers':
        return <AdminFarmerManagement />;
      case 'investors':
        return <AdminInvestorManagement />;
      case 'farms':
      case 'verification':
        return <AdminFarmVerification />;
      case 'investments':
        return <AdminInvestmentModeration />;
      case 'group-projects-review':
        return <AdminGroupProjectReview />;
      case 'marketplace':
        return <AdminMarketplaceManagement />;
      case 'reports':
        return <AdminReports />;
      case 'analytics':
        return <AdminAnalytics />;
      case 'notifications':
        return <AdminNotifications />;
      case 'ai':
        return <AdminFarmAiMonitoring />;
      case 'audit':
        return <AdminAuditLogs />;
      case 'settings':
        return <AdminSettings />;
      default:
        return <AdminOverview onNavigateSection={setAdminActiveSection} />;
    }
  };

  const activeNavItem = navItems.find((item) => item.id === adminActiveSection) ?? navItems[0];

  return (
    <div className="min-h-dvh bg-[var(--canvas)] font-sans md:pl-[264px]">
      <AppSidebar
        items={navItems}
        activeId={adminActiveSection}
        onSelect={setAdminActiveSection}
        subtitle="Super Admin Console"
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        footer={
          <div className="space-y-1">
            <div className="mb-3 flex items-center gap-3 border-b border-white/10 pb-3">
              <img src={currentUser.avatar} alt={currentUser.name} className="h-9 w-9 rounded-full object-cover" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{currentUser.name}</p>
                <p className="text-[11px] text-[var(--sidebar-muted)]">Administrator</p>
              </div>
            </div>
            <button type="button" onClick={() => setActiveTab('home')} className="sidebar-link">
              <Sprout size={17} />
              <span>Public app</span>
            </button>
            <button type="button" onClick={() => setActiveTab('profile')} className="sidebar-link">
              <Settings size={17} />
              <span>Appearance settings</span>
            </button>
            <button type="button" onClick={() => void logout()} className="sidebar-link">
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        }
      />

      <TopBar
        title={activeNavItem.label}
        subtitle="Mundivo platform operations, verification and transparency."
        onOpenMenu={() => setMobileOpen(true)}
        admin
      />

      <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        {renderActiveSection()}
      </main>
    </div>
  );
};
