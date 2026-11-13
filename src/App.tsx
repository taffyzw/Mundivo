import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { BottomNav } from './components/layout/BottomNav';
import { SiteFooter } from './components/layout/SiteFooter';
import { LandingPage } from './components/landing/LandingPage';
import { SwipeDiscovery } from './components/discovery/SwipeDiscovery';
import { FarmAI } from './components/ai/FarmAI';
import { Marketplace } from './components/market/Marketplace';
import { MessagingCenter } from './components/messages/MessagingCenter';
import { FarmerDashboard } from './components/dashboard/FarmerDashboard';
import { InvestorDashboard } from './components/dashboard/InvestorDashboard';
import { BuyerDashboard } from './components/dashboard/BuyerDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ProfileView } from './components/profile/ProfileView';
import { FarmerOnboarding } from './components/onboarding/FarmerOnboarding';
import { InvestorOnboarding } from './components/onboarding/InvestorOnboarding';
import { MatchesPage } from './components/matches/MatchesPage';
import { MatchModal } from './components/discovery/MatchModal';
import { OpportunityDetailModal } from './components/discovery/OpportunityDetailModal';
import { InvestorDetailModal } from './components/discovery/InvestorDetailModal';
import { ReportModal } from './components/common/ReportModal';
import { AuthModal } from './components/auth/AuthModal';
import { ProductUploadModal } from './components/market/ProductUploadModal';
import { GroupProjectsPage } from './components/group-projects/GroupProjectsPage';
import { GroupProjectDetailModal } from './components/group-projects/GroupProjectDetailModal';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, LockKeyhole } from 'lucide-react';

const MainContent: React.FC = () => {
  const { activeTab, toast, isAuthenticated, isAuthInitializing, currentRole, setIsAuthModalOpen, setActiveTab } = useApp();

  if (isAuthInitializing) {
    return <div className="min-h-screen grid place-items-center bg-[#F8F9F4] text-[#1B4332] text-sm font-bold">Securing your Mundivo session…</div>;
  }

  const isPublicView =
    activeTab === 'home' ||
    activeTab === 'landing' ||
    activeTab === 'discover' ||
    activeTab === 'market' ||
    activeTab === 'group-projects' ||
    activeTab === 'farm-ai';
  const roleMismatch =
    ((activeTab === 'farmer-dashboard' || activeTab === 'onboarding-farmer') && currentRole !== 'farmer') ||
    ((activeTab === 'investor-dashboard' || activeTab === 'portfolio' || activeTab === 'onboarding-investor') && currentRole !== 'investor') ||
    (activeTab === 'buyer-dashboard' && currentRole !== 'buyer') ||
    (activeTab === 'admin' && currentRole !== 'admin');

  if (!isAuthenticated && !isPublicView) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F8F9F4] p-5">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
          <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-emerald-50 text-[#1B4332]"><LockKeyhole size={23} /></div>
          <h1 className="text-xl font-black text-[#1B4332]">Sign in to continue</h1>
          <p className="text-sm text-stone-600">Mundivo keeps farmer and investor workspaces private to the account that owns them.</p>
          <button onClick={() => setIsAuthModalOpen(true)} className="w-full rounded-xl bg-[#1B4332] py-3 text-sm font-bold text-white">Sign in or create an account</button>
          <button onClick={() => setActiveTab('home')} className="text-xs font-bold text-stone-500">Return to Mundivo home</button>
        </div>
        <AuthModal />
      </div>
    );
  }

  if (roleMismatch) {
    if (activeTab === 'admin') {
      return (
        <div className="min-h-screen grid place-items-center bg-[#F8F9F4] p-5">
          <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
            <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-rose-50 text-rose-700"><LockKeyhole size={23} /></div>
            <h1 className="text-xl font-black text-[#1B4332]">Access denied</h1>
            <p className="text-sm text-stone-600">This area is restricted to authenticated Mundivo administrators.</p>
            <button onClick={() => setActiveTab('home')} className="w-full rounded-xl bg-[#1B4332] py-3 text-sm font-bold text-white">Return to Mundivo home</button>
          </div>
        </div>
      );
    }
    const workspace = currentRole === 'farmer'
      ? 'farmer-dashboard'
      : currentRole === 'investor'
        ? 'investor-dashboard'
        : currentRole === 'buyer'
          ? 'buyer-dashboard'
          : 'admin';
    return (
      <div className="min-h-screen grid place-items-center bg-[#F8F9F4] p-5">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
          <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-amber-50 text-amber-700"><LockKeyhole size={23} /></div>
          <h1 className="text-xl font-black text-[#1B4332]">Workspace restricted</h1>
          <p className="text-sm text-stone-600">Your signed-in {currentRole} account cannot access another role’s dashboard.</p>
          <button onClick={() => setActiveTab(workspace)} className="w-full rounded-xl bg-[#1B4332] py-3 text-sm font-bold text-white">Open my workspace</button>
        </div>
      </div>
    );
  }

  // If viewing admin system, render dedicated admin layout full-screen
  if (activeTab === 'admin') {
    return (
      <div className="min-h-screen bg-slate-100 font-sans">
        {toast && (
          <div
            id="global-toast-notification"
            className="fixed top-6 right-6 z-50 max-w-sm p-3.5 rounded-2xl shadow-xl border border-slate-200 bg-white flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200"
          >
            {toast.type === 'success' && <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />}
            {toast.type === 'info' && <Info size={18} className="text-blue-600 shrink-0" />}
            {toast.type === 'warning' && <AlertTriangle size={18} className="text-amber-600 shrink-0" />}
            {toast.type === 'error' && <AlertCircle size={18} className="text-rose-600 shrink-0" />}
            <p className="text-xs font-semibold text-slate-800 leading-snug">{toast.message}</p>
          </div>
        )}
        <AdminDashboard />
      </div>
    );
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'landing':
      case 'home':
        return <LandingPage />;
      case 'discover':
        return <SwipeDiscovery />;
      case 'matches':
        return <MatchesPage />;
      case 'farm-ai':
        return <FarmAI />;
      case 'market':
        return <Marketplace />;
      case 'group-projects':
        return <GroupProjectsPage />;
      case 'messages':
        return <MessagingCenter />;
      case 'farmer-dashboard':
        return <FarmerDashboard />;
      case 'investor-dashboard':
      case 'portfolio':
        return <InvestorDashboard />;
      case 'buyer-dashboard':
        return <BuyerDashboard />;
      case 'profile':
        return <ProfileView />;
      case 'onboarding-farmer':
        return <FarmerOnboarding />;
      case 'onboarding-investor':
        return <InvestorOnboarding />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9F4] text-[#2D312E] flex flex-col font-sans selection:bg-[#81B29A]/30 selection:text-[#1B4332] pb-16 md:pb-0">
      {/* Toast Notification Banner */}
      {toast && (
        <div
          id="global-toast-notification"
          className="fixed top-20 right-4 z-50 max-w-sm p-3.5 rounded-2xl shadow-xl shadow-stone-200/50 border border-stone-200 bg-white flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200"
        >
          {toast.type === 'success' && <CheckCircle2 size={18} className="text-[#1B4332] shrink-0" />}
          {toast.type === 'info' && <Info size={18} className="text-[#81B29A] shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle size={18} className="text-[#D4A373] shrink-0" />}
          {toast.type === 'error' && <AlertCircle size={18} className="text-[#E07A5F] shrink-0" />}
          <p className="text-xs font-semibold text-[#2D312E] leading-snug">{toast.message}</p>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar />

      {/* Main View Router */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-4 py-3 sm:py-6">
        {renderActiveView()}
      </main>

      {isPublicView && <SiteFooter />}

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Global Modals */}
      <MatchModal />
      <OpportunityDetailModal />
      <InvestorDetailModal />
      <ReportModal />
      <AuthModal />
      <ProductUploadModal />
      <GroupProjectDetailModal />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;
