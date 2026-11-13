import React from 'react';
import {
  Heart,
  Bot,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Tractor,
  TrendingUp,
  LayoutDashboard,
  Shield,
  MessageSquare,
  Smartphone,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const LandingPage: React.FC = () => {
  const { setActiveTab, currentRole, currentUser, isAuthenticated, setIsAuthModalOpen } = useApp();

  const isFarmer = currentRole === 'farmer';
  const isInvestor = currentRole === 'investor';
  const isBuyer = currentRole === 'buyer';
  const isAdmin = currentRole === 'admin';

  return (
    <div id="landing-page" className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* 1. Header: Mundivo Logo & Simple Welcome Message */}
      <section className="text-center space-y-4 pt-2 sm:pt-6">
        <div className="inline-flex items-center justify-center gap-2.5 px-4 py-1.5 rounded-full bg-[#E9EDC9]/80 text-[#1B4332] text-xs font-bold border border-[#81B29A]/30">
          <Sparkles size={14} className="text-[#E07A5F]" />
          <span>Connecting Agriculture. Growing Opportunity.</span>
        </div>

        <div className="space-y-3">
          <h1 className="sr-only">MUNDIVO</h1>
          <img
            src="/mundivo-logo-full.png"
            alt="MUNDIVO — Connecting Agriculture. Growing Opportunity."
            className="mx-auto block h-28 sm:h-36 w-auto object-contain"
          />
          <p className="text-base sm:text-lg text-stone-700 font-medium max-w-xl mx-auto leading-relaxed">
            {!isAuthenticated && <>Zimbabwe’s trusted digital meeting place for farmers building resilient businesses and investors backing transparent agricultural growth.</>}
            {isAuthenticated && isFarmer && (
              <>
                Welcome, <span className="font-bold text-[#1B4332]">{currentUser.name}</span>. Connect with investors, get real-time crop advice, and list your harvest.
              </>
            )}
            {isAuthenticated && isInvestor && (
              <>
                Welcome, <span className="font-bold text-[#1B4332]">{currentUser.name}</span>. Discover Zimbabwean farms, evaluate opportunities with AI, and trade produce.
              </>
            )}
            {isAuthenticated && isBuyer && (
              <>
                Welcome, <span className="font-bold text-[#1B4332]">{currentUser.name}</span>. Source bulk grain, horticulture, and livestock directly from producers.
              </>
            )}
            {isAuthenticated && isAdmin && (
              <>
                Welcome to the Management Portal. Switch roles to test user flows or open the Compliance & Operations Console.
              </>
            )}
          </p>
        </div>

        {!isAuthenticated && <div className="flex flex-wrap justify-center gap-3 pt-2"><button onClick={() => setIsAuthModalOpen(true)} className="rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-black text-white shadow-lg hover:bg-[#143526]">Join as a farmer or investor</button><button onClick={() => setIsAuthModalOpen(true)} className="rounded-xl border border-[#1B4332] px-5 py-3 text-sm font-black text-[#1B4332] hover:bg-[#F1F3EC]">Sign in securely</button></div>}

        {/* Android app download */}
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-between gap-3 rounded-2xl border border-[#81B29A]/35 bg-white/80 p-4 shadow-sm sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9EDC9] text-[#1B4332]">
              <Smartphone size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-black text-[#1B4332]">MUNDIVO for Android</p>
              <p className="text-[11px] font-medium text-stone-500">Android app installation required.</p>
            </div>
          </div>
          <a
            href="/downloads/mundivo-android.apk"
            download="Mundivo-Android.apk"
            type="application/vnd.android.package-archive"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-xs font-black text-white shadow-md transition-colors hover:bg-[#143526] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#81B29A] focus-visible:ring-offset-2 sm:w-auto"
          >
            <Download size={16} className="text-[#E9EDC9]" aria-hidden="true" />
            Download MUNDIVO for Android
          </a>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#D7D7CD] bg-white shadow-sm">
          <img
            src="/images/demo/farms/zimbabwe-maize-irrigation-hero.webp"
            alt="Zimbabwean farmers walking beside an irrigated maize field"
            className="h-56 w-full object-cover sm:h-72"
          />
        </div>

        {/* Role Badge Indicator */}
        {isAuthenticated &&
        <div className="flex items-center justify-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-stone-200 text-stone-600 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#81B29A]" />
            Viewing as: <strong className="capitalize text-[#1B4332]">{currentRole}</strong>
          </span>

          {isAdmin ? (
            <button
              onClick={() => setActiveTab('admin')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#1B4332] text-white hover:bg-[#153427] transition-colors"
            >
              <Shield size={12} />
              Open Admin Console
            </button>
          ) : (
            <button
              onClick={() => {
                if (isFarmer) setActiveTab('farmer-dashboard');
                else if (isInvestor) setActiveTab('investor-dashboard');
                else if (isBuyer) setActiveTab('buyer-dashboard');
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-[#1B4332] hover:bg-[#F1F3EC] transition-colors"
            >
              <LayoutDashboard size={12} />
              Open My Portal
            </button>
          )}
        </div>
        }
      </section>

      {/* 2. Three Main Actions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        {/* Action 1: Discover */}
        <div
          id="action-card-discover"
          onClick={() => setActiveTab('discover')}
          className="group cursor-pointer p-6 sm:p-7 rounded-3xl bg-white border border-stone-200/90 shadow-sm hover:shadow-xl hover:border-[#81B29A]/50 transition-all duration-200 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <Heart size={28} className="fill-rose-500 text-rose-500" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-[#1B4332] flex items-center gap-2">
                Discover
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                {isFarmer
                  ? 'Swipe through investors seeking agricultural opportunities and matching your crop cycles.'
                  : isInvestor
                  ? 'Swipe through Zimbabwean commercial farms with land-tenure information and farmer-projected yields.'
                  : 'Explore vetted commercial farms and producers across Zimbabwe for supply partnerships.'}
              </p>
            </div>
          </div>

          <div className="flex items-center text-xs sm:text-sm font-bold text-[#1B4332] group-hover:text-[#E07A5F] transition-colors pt-2">
            <span>{isFarmer ? 'Find Investors' : 'Start Swiping'}</span>
            <ArrowRight size={16} className="ml-1.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Action 2: Farm AI */}
        <div
          id="action-card-ai"
          onClick={() => setActiveTab('farm-ai')}
          className="group cursor-pointer p-6 sm:p-7 rounded-3xl bg-white border border-stone-200/90 shadow-sm hover:shadow-xl hover:border-[#81B29A]/50 transition-all duration-200 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <Bot size={28} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-[#1B4332] flex items-center gap-2">
                Farm AI
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                {isFarmer
                  ? 'Instant agronomy advice on top dressing, pest identification, soil types, and harvest preparation.'
                  : isInvestor
                  ? 'Analyze crop economics, regional rainfall patterns, and agricultural yield benchmarks.'
                  : 'Ask about market price trends, seasonal commodity supplies, and storage standards.'}
              </p>
            </div>
          </div>

          <div className="flex items-center text-xs sm:text-sm font-bold text-[#1B4332] group-hover:text-[#81B29A] transition-colors pt-2">
            <span>Ask a Question</span>
            <ArrowRight size={16} className="ml-1.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Action 3: Farm Market */}
        <div
          id="action-card-market"
          onClick={() => setActiveTab('market')}
          className="group cursor-pointer p-6 sm:p-7 rounded-3xl bg-white border border-stone-200/90 shadow-sm hover:shadow-xl hover:border-[#81B29A]/50 transition-all duration-200 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
              <ShoppingBag size={28} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-[#1B4332] flex items-center gap-2">
                Farm Market
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
                {isFarmer
                  ? 'List your maize, wheat, blueberries, or livestock directly to buyers without middlemen.'
                  : 'Browse and buy fresh agricultural commodities, grains, and produce directly from farms.'}
              </p>
            </div>
          </div>

          <div className="flex items-center text-xs sm:text-sm font-bold text-[#1B4332] group-hover:text-[#D4A373] transition-colors pt-2">
            <span>Browse Produce</span>
            <ArrowRight size={16} className="ml-1.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </section>

      {/* 3. Subtle Quick Footer Shortcuts */}
      <section className="pt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-stone-500 font-medium">
        <button
          onClick={() => setActiveTab('profile')}
          className="hover:text-[#1B4332] transition-colors"
        >
          👤 My Account & Verification
        </button>
        <span>•</span>
        <button
          onClick={() => setActiveTab('messages')}
          className="hover:text-[#1B4332] transition-colors"
        >
          💬 Direct Messages
        </button>
        <span>•</span>
        <button
          onClick={() => {
            if (isFarmer) setActiveTab('farmer-dashboard');
            else if (isInvestor) setActiveTab('investor-dashboard');
            else if (isBuyer) setActiveTab('buyer-dashboard');
            else setActiveTab('admin');
          }}
          className="hover:text-[#1B4332] transition-colors"
        >
          📊 Role Dashboard
        </button>
      </section>
    </div>
  );
};
