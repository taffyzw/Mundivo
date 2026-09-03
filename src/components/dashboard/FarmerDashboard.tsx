import React from 'react';
import {
  TrendingUp,
  DollarSign,
  Heart,
  Package,
  Plus,
  Bot,
  Calendar,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VerificationBadge } from '../common/VerificationBadge';

export const FarmerDashboard: React.FC = () => {
  const {
    currentUser,
    opportunities,
    products,
    matches,
    groupProjects,
    setActiveTab,
    setSelectedOpportunity,
    setIsProductUploadOpen,
    deleteProduct,
    isOnboardingComplete,
  } = useApp();

  // Farmer's own opportunities & products
  const myOpportunities = opportunities.filter((o) => o.farmerId === currentUser.id);
  const myProducts = products.filter((p) => p.farmerId === currentUser.id);

  const totalFundingGoal = myOpportunities.reduce((acc, o) => acc + o.fundingRequired, 0);
  const totalRaised = myOpportunities.reduce((acc, o) => acc + o.amountRaised, 0);
  const averageFundedPercent = totalFundingGoal > 0 ? Math.round((totalRaised / totalFundingGoal) * 100) : 0;

  return (
    <div id="farmer-dashboard-view" className="max-w-7xl mx-auto w-full p-3 sm:p-6 space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-[32px] bg-[#1B4332] text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest font-black text-[#E9EDC9]">
              Farmer Control Center
            </span>
            <VerificationBadge type="verified_farmer" size="sm" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Welcome back, {currentUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#F1F3EC]/90 max-w-xl font-medium">
            Track your farm financing rounds, investor matchmaking requests, crop milestones, and marketplace orders.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            id="farmer-ask-ai-btn"
            onClick={() => setActiveTab('farm-ai')}
            className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs backdrop-blur-xs flex items-center gap-2 border border-white/20 transition-colors"
          >
            <Bot size={16} />
            <span>Consult Farm AI</span>
          </button>
          <button
            id="farmer-add-produce-btn"
            onClick={() => setIsProductUploadOpen(true)}
            className="px-5 py-3 rounded-2xl bg-[#E07A5F] hover:bg-[#C15438] text-white font-black text-xs shadow-md flex items-center gap-2 transition-transform active:scale-95"
          >
            <Plus size={16} />
            <span>List New Products</span>
          </button>
        </div>
      </div>

      {/* 4 Stat Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Total Capital Raised
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#1B4332]">
            ${totalRaised.toLocaleString()}
          </div>
          <p className="text-[11px] text-stone-500 font-medium">
            Goal: ${totalFundingGoal.toLocaleString()} ({averageFundedPercent}%)
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Active Investor Matches
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#2D312E]">
            {matches.length}
          </div>
          <p className="text-[11px] text-[#1B4332] font-bold">
            Mutual interest confirmed
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Marketplace Listings
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#2D312E]">
            {myProducts.length}
          </div>
          <p className="text-[11px] text-stone-500 font-medium">
            Verified harvest produce
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Land Verification Status
          </span>
          <div className="text-sm sm:text-base font-black text-[#1B4332] flex items-center gap-1.5 pt-1">
            <CheckCircle2 size={18} className="text-[#81B29A]" />
            <span>99-Yr Lease Verified</span>
          </div>
          <p className="text-[11px] text-stone-500 font-medium">Agritex Inspection: Cleared</p>
        </div>
      </div>

      <section className="rounded-[28px] border border-stone-200 bg-white p-5 sm:p-6 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-black text-[#1B4332]">My Group Projects</h3>
          <button onClick={() => setActiveTab('group-projects')} className="text-xs font-black text-[#1B4332]">Create / View</button>
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupProjects.filter((project) => project.farmerId === currentUser.id).slice(0, 2).map((project) => (
            <div key={project.id} className="rounded-[24px] border border-stone-200 bg-stone-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-black text-[#2D312E]">{project.projectName}</h4>
                <span className="rounded-full bg-[#E9EDC9] px-2 py-1 text-[10px] font-black uppercase tracking-[0.15em] text-[#1B4332]">{project.status}</span>
              </div>
              <div className="mt-3 space-y-2 text-xs text-stone-600">
                <p>Target: ${project.fundingTarget.toLocaleString()}</p>
                <p>Committed: ${project.amountCommitted.toLocaleString()}</p>
                <p>Investors: {project.numberOfInvestors}</p>
                <p>Verification: {project.verificationStatus}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Active Campaigns Section */}
      {!isOnboardingComplete() && (
        <button onClick={() => setActiveTab('onboarding-farmer')} className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left text-sm font-bold text-amber-900">
          Complete your farm setup to unlock your full farmer profile →
        </button>
      )}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-[#1B4332]">My Listed Products</h3>
          <span className="text-xs font-bold text-stone-500">{myProducts.length} listing{myProducts.length === 1 ? '' : 's'}</span>
        </div>
        {myProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myProducts.map((product) => (
              <div key={product.id} className="flex items-center gap-4 p-4 rounded-[24px] bg-white border border-gray-200 shadow-md">
                <img src={product.images[0]} alt="" className="w-16 h-16 rounded-2xl object-cover bg-stone-100" />
                <div className="min-w-0 flex-1">
                  <h4 className="font-black text-[#2D312E] truncate">{product.name}</h4>
                  <p className="text-xs text-stone-500">{product.quantityAvailable} {product.unit} · ${product.pricePerUnit}/{product.unit}</p>
                  <p className="text-[11px] text-stone-400 truncate">{product.location}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Remove "${product.name}" from the marketplace?`)) deleteProduct(product.id);
                  }}
                  className="p-2 rounded-xl text-stone-400 hover:text-rose-700 hover:bg-rose-50"
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-[24px] bg-white border border-dashed border-stone-300 text-center text-sm text-stone-500">
            You have not listed any products yet.
          </div>
        )}
      </section>

      {/* Active Campaigns Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-[#1B4332]">My Farm Investment Campaigns</h3>
          <button
            onClick={() => setActiveTab('discover')}
            className="text-xs font-bold text-[#1B4332] hover:text-[#153427] flex items-center gap-1"
          >
            <span>Explore Live Deck</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myOpportunities.map((opp) => {
            const pct = Math.min(100, Math.round((opp.amountRaised / opp.fundingRequired) * 100));
            return (
              <div
                key={opp.id}
                onClick={() => setSelectedOpportunity(opp)}
                className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md hover:shadow-xl transition-all cursor-pointer space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#1B4332] bg-[#E9EDC9] px-2.5 py-0.5 rounded-full border border-[#81B29A]/40">
                      {opp.category}
                    </span>
                    <h4 className="text-base font-black text-[#2D312E] mt-1.5">{opp.farmName}</h4>
                    <p className="text-xs text-stone-500 font-medium">📍 {opp.location}</p>
                  </div>
                  <span className="text-xs font-black text-[#E07A5F] bg-[#E07A5F]/10 px-2.5 py-1 rounded-full border border-[#E07A5F]/20">
                    {opp.projectedReturnPercent}% Return
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[#1B4332]">${opp.amountRaised.toLocaleString()} Raised</span>
                    <span className="text-stone-500">Target: ${opp.fundingRequired.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-[#F1F3EC] h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#1B4332] h-full rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-500 pt-2 border-t border-gray-100 font-medium">
                  <span>Term: {opp.expectedDurationMonths} Months</span>
                  <span className="font-bold text-[#1B4332]">View Details →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Production Milestones & Farm AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Milestones Card */}
        <div className="p-6 rounded-[32px] bg-white border border-gray-200 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-[#1B4332] flex items-center gap-2">
              <Calendar size={18} className="text-[#81B29A]" />
              <span>Upcoming Agronomy Milestones</span>
            </h3>
            <span className="text-[11px] text-stone-400 font-bold">October 2024</span>
          </div>

          <div className="space-y-3">
            {[
              {
                title: 'Summer Maize Planting & Basal Compound D Application',
                due: 'In 4 days',
                done: false,
                tag: 'Input Application',
              },
              {
                title: 'Solar Borehole Pump Calibration & Drip Flushing',
                due: 'In 9 days',
                done: false,
                tag: 'Irrigation',
              },
              {
                title: 'First Fall Armyworm Pheromone Trap Inspection',
                due: 'Completed',
                done: true,
                tag: 'Crop Protection',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F8F9F4] border border-gray-200 text-xs font-medium"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      item.done ? 'bg-[#1B4332] text-white' : 'border border-stone-300 text-transparent'
                    }`}
                  >
                    <CheckCircle2 size={12} />
                  </div>
                  <div>
                    <span className={`font-bold ${item.done ? 'line-through text-stone-400' : 'text-[#2D312E]'}`}>
                      {item.title}
                    </span>
                    <span className="block text-[10px] text-stone-500 font-medium">{item.tag}</span>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                    item.done ? 'bg-stone-200 text-stone-600' : 'bg-[#E9EDC9] text-[#1B4332]'
                  }`}
                >
                  {item.due}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Advisory Highlights Card */}
        <div className="p-6 rounded-[32px] bg-[#1B4332] text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black flex items-center gap-2 text-[#E9EDC9]">
              <Sparkles size={18} className="text-[#D4A373]" />
              <span>Farm AI Agronomy Insights</span>
            </h3>
            <span className="text-[10px] bg-white/10 px-2.5 py-0.5 rounded-full text-[#E9EDC9] font-black border border-white/20">
              ZIMBABWE MET UPDATE
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-1.5 text-xs text-[#F1F3EC]">
            <span className="font-black text-[#E9EDC9] block">🌧️ Regional Rainfall Forecast:</span>
            <p className="leading-relaxed font-medium">
              Early seasonal precipitation expected in Mashonaland Central over the next 10 days. Optimal soil moisture window for maize seed drilling is approaching.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-1.5 text-xs text-[#F1F3EC]">
            <span className="font-black text-[#E9EDC9] block">🧪 Soil pH Recommendation:</span>
            <p className="leading-relaxed font-medium">
              Apply 500kg/Ha Agricultural Lime prior to final disk harrowing to maintain pH above 5.5 and optimize phosphorus absorption.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('farm-ai')}
            className="w-full py-3 rounded-2xl bg-[#E07A5F] hover:bg-[#C15438] text-white font-black text-xs transition-colors flex items-center justify-center gap-2 shadow-md"
          >
            <span>Ask Custom Question to Farm AI</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
