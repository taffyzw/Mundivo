import React from 'react';
import {
  ShoppingBag,
  TrendingUp,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  PackageCheck,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ZIM_COMMODITY_PRICES } from '../../data/mockData';

export const BuyerDashboard: React.FC = () => {
  const { inquiries, currentUser, setActiveTab, setSelectedProduct, products } = useApp();

  return (
    <div id="buyer-dashboard-view" className="max-w-7xl mx-auto w-full p-3 sm:p-6 space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-[32px] bg-[#1B4332] text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest font-black text-[#E9EDC9]">
            Off-Taker & Buyer Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
            Welcome, {currentUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#F1F3EC]/90 mt-0.5 font-medium">
            Direct farm gate sourcing, bulk grain contracts, logistics coordination, and commodity benchmark prices.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('market')}
          className="px-6 py-3.5 rounded-2xl bg-[#E07A5F] hover:bg-[#C15438] text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 transition-transform active:scale-95 shrink-0"
        >
          <ShoppingBag size={16} />
          <span>Browse All Produce</span>
        </button>
      </div>

      {/* Reference commodity benchmarks (not a live exchange feed) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-black text-[#1B4332] flex items-center gap-2">
            <TrendingUp size={18} className="text-[#81B29A]" />
            <span>Reference Commodity Benchmarks</span>
          </h3>
          <span className="text-[11px] text-stone-500 font-bold text-right">Illustrative prices; confirm before trading</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ZIM_COMMODITY_PRICES.map((comm, idx) => (
            <div key={idx} className="p-4 bg-white rounded-[24px] border border-gray-200 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-stone-500 block truncate">{comm.commodity}</span>
              <div className="text-base font-black text-[#1B4332]">
                ${comm.priceUsd} <span className="text-[10px] font-normal text-stone-400">/{comm.unit}</span>
              </div>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full inline-block ${
                  comm.trend.startsWith('+') ? 'bg-[#E9EDC9] text-[#1B4332]' : 'bg-[#E07A5F]/15 text-[#E07A5F]'
                }`}
              >
                {comm.trend}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Active Inquiries & Orders */}
      <div className="p-5 sm:p-6 rounded-[32px] bg-white border border-gray-200 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-[#1B4332]">My Purchase Inquiries & Dispatches</h3>
          <span className="text-xs text-stone-500 font-bold">{inquiries.length} Active Records</span>
        </div>

        {inquiries.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {inquiries.map((inq) => (
              <div key={inq.id} className="py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
                <div>
                  <h4 className="font-bold text-[#2D312E]">{inq.productName}</h4>
                  <p className="text-xs text-stone-500 font-medium">
                    Requested: {inq.quantityRequested} {inq.unit} @ ${inq.offeredPricePerUnit}/{inq.unit}
                  </p>
                  <p className="text-[11px] text-stone-400 font-medium">Delivery: {inq.deliveryPreference}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E9EDC9] text-[#1B4332] border border-[#81B29A]/40 font-black text-xs uppercase">
                  {inq.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-stone-400 space-y-2">
            <PackageCheck size={32} className="mx-auto text-stone-300" />
            <p className="font-medium">No active produce inquiries placed yet.</p>
            <button
              onClick={() => setActiveTab('market')}
              className="text-[#1B4332] font-black hover:underline"
            >
              Search farm produce in the marketplace →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
