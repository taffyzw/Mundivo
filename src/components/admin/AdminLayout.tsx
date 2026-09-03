import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Tractor,
  Briefcase,
  FileCheck,
  TrendingUp,
  ShoppingBag,
  ShieldAlert,
  BarChart3,
  Bell,
  Bot,
  Activity,
  Settings,
  LogOut,
  ChevronRight,
  Shield,
  Search,
  Menu,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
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
    switchUserRole,
    setActiveTab,
    verificationRequests,
    reports,
    opportunities,
    products,
    adminActiveSection,
    setAdminActiveSection,
  } = useApp();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // If user is not admin, show secure access guard
  if (currentRole !== 'admin') {
    return <AdminAccessGuard />;
  }

  const pendingVerificationsCount = verificationRequests.filter(v => v.status === 'pending').length;
  const pendingReportsCount = reports.filter(r => r.status === 'pending' || r.status === 'open').length;
  const pendingOppsCount = opportunities.filter(o => (o as any).moderationStatus === 'pending_approval' || o.status === 'pending_approval').length;
  const pendingProdsCount = products.filter(p => p.moderationStatus === 'pending_approval').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, badge: null },
    { id: 'users', label: 'All Users Directory', icon: Users, badge: null },
    { id: 'farmers', label: 'Farmers & Estates', icon: Tractor, badge: null },
    { id: 'investors', label: 'Investors & Funds', icon: Briefcase, badge: null },
    { id: 'farms', label: 'Land & Tenure Hub', icon: FileCheck, badge: pendingVerificationsCount > 0 ? pendingVerificationsCount : null },
    { id: 'verification', label: 'Verification Center', icon: Shield, badge: pendingVerificationsCount > 0 ? pendingVerificationsCount : null },
    { id: 'investments', label: 'Opportunity Review', icon: TrendingUp, badge: pendingOppsCount > 0 ? pendingOppsCount : null },
    { id: 'group-projects-review', label: 'Group Project Review', icon: Shield, badge: null },
    { id: 'marketplace', label: 'Marketplace Produce', icon: ShoppingBag, badge: pendingProdsCount > 0 ? pendingProdsCount : null },
    { id: 'reports', label: 'Disputes & Reports', icon: ShieldAlert, badge: pendingReportsCount > 0 ? pendingReportsCount : null, alert: pendingReportsCount > 0 },
    { id: 'analytics', label: 'Growth Analytics', icon: BarChart3, badge: null },
    { id: 'notifications', label: 'Platform Broadcasts', icon: Bell, badge: null },
    { id: 'ai', label: 'Farm AI Monitoring', icon: Bot, badge: null },
    { id: 'audit', label: 'Security Audit Logs', icon: Activity, badge: null },
    { id: 'settings', label: 'Platform Settings', icon: Settings, badge: null },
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

  const activeNavItem = navItems.find(item => item.id === adminActiveSection) || navItems[0];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      {/* Mobile Top Bar */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-black text-slate-950">
            FN
          </div>
          <div>
            <span className="font-bold text-sm block leading-none">Farnivo Admin</span>
            <span className="text-[10px] text-emerald-400 font-medium">Zimbabwe Core Operations</span>
          </div>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-xl bg-slate-800 text-white hover:bg-slate-700"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 h-screen w-72 bg-slate-900 text-slate-300 flex flex-col justify-between z-30 transition-transform duration-200 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } border-r border-slate-800 shadow-2xl`}
      >
        {/* Sidebar Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center font-black text-slate-950 text-lg shadow-lg">
              FN
            </div>
            <div>
              <h2 className="font-black text-white text-base tracking-tight leading-tight">Farnivo Admin</h2>
              <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Super Admin Console
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Items List */}
        <div className="p-3 space-y-1 overflow-y-auto flex-1 custom-scrollbar">
          <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Operations & Control
          </span>

          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = adminActiveSection === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setAdminActiveSection(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                {item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white text-emerald-800'
                        : item.alert
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer / User Profile */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-10 h-10 rounded-xl object-cover border border-emerald-500"
            />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-white text-xs block truncate">{currentUser.name}</span>
              <span className="text-[11px] text-slate-400 block truncate">Administrator</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => {
                switchUserRole('farmer');
                setActiveTab('home');
              }}
              className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold text-center transition-colors truncate"
              title="Switch to Farmer view"
            >
              🌾 Public App
            </button>
            <button
              onClick={() => {
                switchUserRole('farmer');
                setActiveTab('home');
              }}
              className="py-1.5 px-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-900/50 text-[11px] font-semibold text-center transition-colors flex items-center justify-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Content Canvas */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-20 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Farnivo Management Console</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-emerald-700 capitalize">{activeNavItem.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('home')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Live Farnivo Frontend
            </button>

            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              ● All Subsystems Online
            </span>
          </div>
        </header>

        {/* Content View Container */}
        <div className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {renderActiveSection()}
        </div>
      </main>
    </div>
  );
};
