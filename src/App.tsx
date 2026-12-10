import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { Sidebar } from './components/layout/Sidebar';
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
import { DownloadAppsPage } from './components/downloads/DownloadAppsPage';
import { DemoAccess } from './components/demo/DemoAccess';
import { isAndroid, isInstalledApp } from './lib/platform';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, LockKeyhole } from 'lucide-react';

const MainContent: React.FC = () => {
  const { activeTab, toast, isAuthenticated, isAuthInitializing, currentRole, setIsAuthModalOpen, setActiveTab, isOnline } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isAuthInitializing) {
    return <div className="min-h-screen grid place-items-center bg-[#F7F2E7] text-[#1B3C2B] text-sm font-bold">Securing your Mundivo session…</div>;
  }

  const isPublicView =
    activeTab === 'home' ||
    activeTab === 'landing' ||
    activeTab === 'discover' ||
    activeTab === 'market' ||
    activeTab === 'group-projects' ||
    activeTab === 'farm-ai' ||
    activeTab === 'download-apps';
  const roleMismatch =
    ((activeTab === 'farmer-dashboard' || activeTab === 'onboarding-farmer') && currentRole !== 'farmer') ||
    ((activeTab === 'investor-dashboard' || activeTab === 'portfolio' || activeTab === 'onboarding-investor') && currentRole !== 'investor') ||
    (activeTab === 'buyer-dashboard' && currentRole !== 'buyer') ||
    (activeTab === 'admin' && currentRole !== 'admin');

  if (!isAuthenticated && !isPublicView) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F7F2E7] p-5">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
          <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-emerald-50 text-[#1B3C2B]"><LockKeyhole size={23} /></div>
          <h1 className="text-xl font-black text-[#1B3C2B]">Sign in to continue</h1>
          <p className="text-sm text-stone-600">Mundivo keeps farmer and investor workspaces private to the account that owns them.</p>
          <button onClick={() => setIsAuthModalOpen(true)} className="w-full rounded-xl bg-[#1B3C2B] py-3 text-sm font-bold text-white">Sign in or create an account</button>
          <button onClick={() => setActiveTab('home')} className="text-xs font-bold text-stone-500">Return to Mundivo home</button>
        </div>
        <AuthModal />
      </div>
    );
  }

  if (roleMismatch) {
    if (activeTab === 'admin') {
      return (
        <div className="min-h-screen grid place-items-center bg-[#F7F2E7] p-5">
          <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
            <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-rose-50 text-rose-700"><LockKeyhole size={23} /></div>
            <h1 className="text-xl font-black text-[#1B3C2B]">Access denied</h1>
            <p className="text-sm text-stone-600">This area is restricted to authenticated Mundivo administrators.</p>
            <button onClick={() => setActiveTab('home')} className="w-full rounded-xl bg-[#1B3C2B] py-3 text-sm font-bold text-white">Return to Mundivo home</button>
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
      <div className="min-h-screen grid place-items-center bg-[#F7F2E7] p-5">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 shadow-xl p-8 text-center space-y-4">
          <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-amber-50 text-amber-700"><LockKeyhole size={23} /></div>
          <h1 className="text-xl font-black text-[#1B3C2B]">Workspace restricted</h1>
          <p className="text-sm text-stone-600">Your signed-in {currentRole} account cannot access another role’s dashboard.</p>
          <button onClick={() => setActiveTab(workspace)} className="w-full rounded-xl bg-[#1B3C2B] py-3 text-sm font-bold text-white">Open my workspace</button>
        </div>
      </div>
    );
  }

  // If viewing admin system, render dedicated admin layout full-screen
  if (activeTab === 'admin') {
    return (
      <div className="app-viewport min-h-screen font-sans">
        {toast && (
          <div
            id="global-toast-notification"
            className="ui-card fixed right-6 top-6 z-50 flex max-w-sm items-center gap-3 p-3.5 animate-in fade-in slide-in-from-top-4 duration-200"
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
      case 'download-apps':
        // Installed Android, iOS and desktop builds must never expose an
        // installer for the app that is already running.
        return isInstalledApp ? <LandingPage /> : <DownloadAppsPage />;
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
    <div className="app-viewport min-h-dvh text-[var(--text)] font-sans pb-[calc(6.5rem+env(safe-area-inset-bottom))] relative flex flex-col">
      {/* Toast Notification Banner */}
      {toast && (
        <div
          id="global-toast-notification"
          className="ui-card fixed right-4 top-20 z-50 flex max-w-sm items-center gap-3 p-3.5 animate-in fade-in slide-in-from-top-4 duration-200"
        >
          {toast.type === 'success' && <CheckCircle2 size={18} className="text-[#1B3C2B] shrink-0" />}
          {toast.type === 'info' && <Info size={18} className="text-[#6F8B5E] shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle size={18} className="text-[#C49A6C] shrink-0" />}
          {toast.type === 'error' && <AlertCircle size={18} className="text-[#B65C45] shrink-0" />}
          <p className="text-xs font-semibold text-[#26332A] leading-snug">{toast.message}</p>
        </div>
      )}

      {/* Online / offline connection indicator */}
      {!isOnline && (
        <div
          id="offline-indicator"
          role="status"
          className="fixed left-1/2 top-3 z-50 -translate-x-1/2 md:left-[calc(50%+132px)] flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 shadow-md"
        >
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          <span>Offline — showing saved data. Mundi uses the offline assistant.</span>
        </div>
      )}

      {/* Sidebar (Android BottomNav remains a separate floating dock on Android) */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpen={() => setSidebarOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        {renderActiveView()}
      </main>

      {isPublicView && <SiteFooter />}

      {/* Android Bottom Navigation (floating dock).
           Rendered only in the actual Android application runtime so the
           dock never appears on the web or desktop builds. */}
      {isAndroid && <BottomNav />}

      {/* Demo Testing Access (shown only when VITE_DEMO_LOGIN_ENABLED=true).
           Demo accounts are provisioned out of band and use the existing
           Supabase Auth flow; no credentials live in frontend code. */}
      <DemoAccess />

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
    <ThemeProvider>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </ThemeProvider>
  );
}

export default App;
