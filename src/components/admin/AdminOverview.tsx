import React from 'react';
import {
  Users,
  Briefcase,
  ShoppingBag,
  ShieldCheck,
  AlertTriangle,
  Activity,
  DollarSign,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck,
  Bot,
  Sparkles,
  Search,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface AdminOverviewProps {
  onNavigateSection: (section: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onNavigateSection }) => {
  const {
    allUsers,
    opportunities,
    products,
    verificationRequests,
    reports,
    pledges,
    auditLogs,
    farmAiMetrics,
    platformSettings,
  } = useApp();

  const farmers = allUsers.filter(u => u.role === 'farmer');
  const investors = allUsers.filter(u => u.role === 'investor');
  const buyers = allUsers.filter(u => u.role === 'buyer');

  const pendingVerifications = verificationRequests.filter(v => v.status === 'pending');
  const pendingOpportunities = opportunities.filter(o => o.status === 'pending_approval' || (o as any).moderationStatus === 'pending_approval');
  const pendingProducts = products.filter(p => p.moderationStatus === 'pending_approval');
  const openReports = reports.filter(r => r.status === 'pending' || r.status === 'open' || r.status === 'under_review');

  const totalRaised = opportunities.reduce((acc, curr) => acc + curr.amountRaised, 0);
  const totalFundingTarget = opportunities.reduce((acc, curr) => acc + curr.fundingRequired, 0);
  const totalPledged = pledges.reduce((acc, curr) => acc + curr.amount, 0);
  const activeUsers = allUsers.filter(user => (user.accountStatus || user.status || 'active') === 'active');
  const activeUserPercent = allUsers.length > 0 ? Math.round((activeUsers.length / allUsers.length) * 100) : 0;

  const attentionItemsCount = pendingVerifications.length + pendingOpportunities.length + pendingProducts.length + openReports.length;

  return (
    <div className="space-y-6">
      {/* Top Banner / System Status */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-2 border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              Administrative Operations Cockpit
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Mundivo Zimbabwe System Overview
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Current monitoring of agricultural financing, Agritex and land-tenure verifications, marketplace trade, and AI agronomy activity recorded in this session.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 shrink-0">
            <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
            <div className="text-xs">
              <span className="text-slate-400 block uppercase tracking-wider font-semibold">Security State</span>
              <span className="text-white font-bold text-sm">Strict Moderation Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div 
          onClick={() => onNavigateSection('users')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Registered</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{allUsers.length}</span>
            <span className="text-xs text-emerald-600 font-medium">{activeUserPercent}% active</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex gap-2">
            <span>🌾 {farmers.length} Farmers</span>
            <span>•</span>
            <span>💼 {investors.length} Investors</span>
            <span>•</span>
            <span>🛒 {buyers.length} Buyers</span>
          </div>
        </div>

        {/* Investment Pipeline */}
        <div 
          onClick={() => onNavigateSection('investments')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Capital Mobilized</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">${totalRaised.toLocaleString()}</span>
            <span className="text-xs text-slate-500">/ ${totalFundingTarget.toLocaleString()}</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>${totalPledged.toLocaleString()} currently in active pledges</span>
          </div>
        </div>

        {/* Verification Queue */}
        <div 
          onClick={() => onNavigateSection('verification')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Verification Queue</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{pendingVerifications.length}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">Pending Review</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>Land Titles, 99-Yr Leases & Agritex certificates</span>
          </div>
        </div>

        {/* Farm AI Health */}
        <div 
          onClick={() => onNavigateSection('ai')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Farm AI Queries</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Bot className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-900">{farmAiMetrics.totalQueries.toLocaleString()}</span>
            <span className="text-xs text-purple-700 font-semibold">{farmAiMetrics.uptimePercent}% uptime</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>Top topic: Fertilizer Top-Dressing & Armyworm</span>
          </div>
        </div>
      </div>

      {/* High-Priority Requires Attention Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full bg-rose-500" />
            <h2 className="text-lg font-bold text-slate-900">Requires Administrative Attention</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
              {attentionItemsCount} pending actions
            </span>
          </div>
          <span className="text-xs text-slate-400">Click any card to inspect and approve</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Item 1: Pending Land Verifications */}
          <div 
            onClick={() => onNavigateSection('verification')}
            className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 hover:bg-amber-50 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Land & ID KYC</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-amber-200 text-amber-900 font-bold">
                  {pendingVerifications.length}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {pendingVerifications.length > 0
                  ? `New applicant "${pendingVerifications[0].userName}" awaiting 99-Yr lease title validation.`
                  : 'All land title & KYC queues are up to date.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-amber-100 flex items-center justify-between text-xs font-semibold text-amber-900">
              <span>Open Verification Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Item 2: Opportunity Moderation */}
          <div 
            onClick={() => onNavigateSection('investments')}
            className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 hover:bg-blue-50 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Investments</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-blue-200 text-blue-900 font-bold">
                  {pendingOpportunities.length}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {pendingOpportunities.length > 0
                  ? `${pendingOpportunities.length} opportunity models submitted for projected ROI & land checks.`
                  : 'All active investment opportunities reviewed and verified.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-blue-100 flex items-center justify-between text-xs font-semibold text-blue-900">
              <span>Moderate Investments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Item 3: Marketplace Moderation */}
          <div 
            onClick={() => onNavigateSection('marketplace')}
            className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Market Listings</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-200 text-emerald-900 font-bold">
                  {pendingProducts.length}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {pendingProducts.length > 0
                  ? `${pendingProducts.length} batch produce listings awaiting grade & pricing inspection.`
                  : 'Marketplace produce listings verified and active.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs font-semibold text-emerald-900">
              <span>Moderate Marketplace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Item 4: Complaints & Reports */}
          <div 
            onClick={() => onNavigateSection('reports')}
            className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-800">Reports & Frauds</span>
                <span className="px-2 py-0.5 text-xs rounded-full bg-rose-200 text-rose-900 font-bold">
                  {openReports.length}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {openReports.length > 0
                  ? `${openReports.length} user complaints regarding unverified yields or delays.`
                  : 'Zero open complaints or fraudulent user reports.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-rose-100 flex items-center justify-between text-xs font-semibold text-rose-900">
              <span>Review Reports Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Quick Actions & Live Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Platform Health & Quick Navigation */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Management Shortcuts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">Direct Administrative Portals</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <button
                onClick={() => onNavigateSection('farmers')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-100 hover:border-emerald-200 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
                  🌾
                </div>
                <h4 className="text-sm font-bold text-slate-800 group-hover:text-emerald-800">Farmers Hub</h4>
                <p className="text-xs text-slate-500 mt-0.5">{farmers.length} Registered</p>
              </button>

              <button
                onClick={() => onNavigateSection('investors')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-2">
                  💼
                </div>
                <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-800">Investors Hub</h4>
                <p className="text-xs text-slate-500 mt-0.5">{investors.length} Verified</p>
              </button>

              <button
                onClick={() => onNavigateSection('farms')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-100 hover:border-amber-200 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center mb-2">
                  📜
                </div>
                <h4 className="text-sm font-bold text-slate-800 group-hover:text-amber-800">Land Tenure Hub</h4>
                <p className="text-xs text-slate-500 mt-0.5">Leases & Deeds</p>
              </button>

              <button
                onClick={() => onNavigateSection('analytics')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-100 hover:border-purple-200 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center mb-2">
                  📊
                </div>
                <h4 className="text-sm font-bold text-slate-800 group-hover:text-purple-800">Deep Analytics</h4>
                <p className="text-xs text-slate-500 mt-0.5">Growth & Pledges</p>
              </button>

              <button
                onClick={() => onNavigateSection('notifications')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-100 hover:border-rose-200 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center mb-2">
                  📢
                </div>
                <h4 className="text-sm font-bold text-slate-800 group-hover:text-rose-800">Broadcasts</h4>
                <p className="text-xs text-slate-500 mt-0.5">Platform Notices</p>
              </button>

              <button
                onClick={() => onNavigateSection('settings')}
                className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-300 transition-all text-left group"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center mb-2">
                  ⚙️
                </div>
                <h4 className="text-sm font-bold text-slate-800">System Settings</h4>
                <p className="text-xs text-slate-500 mt-0.5">Policies & Rules</p>
              </button>
            </div>
          </div>

          {/* Platform Settings Status Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Policy Enforcement</span>
              <h4 className="text-base font-bold text-slate-900">Anti-Fraud & Verification Strictness</h4>
              <p className="text-xs text-slate-500">
                Land tenure proof required: <strong className="text-emerald-700">{platformSettings.requireLandTenureForListing ? 'Enabled' : 'Disabled'}</strong> • 
                Max projected return cap: <strong className="text-emerald-700">{platformSettings.maxProjectedReturnCap}%</strong>
              </p>
            </div>
            <button
              onClick={() => onNavigateSection('settings')}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all shrink-0"
            >
              Configure Policy Rules
            </button>
          </div>
        </div>

        {/* Right 1 Col: Recent Audit Trail */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Live Audit Trail</h3>
              </div>
              <button
                onClick={() => onNavigateSection('audit')}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                View Full Log
              </button>
            </div>

            <div className="space-y-3.5">
              {auditLogs.slice(0, 5).map(log => (
                <div key={log.id} className="text-xs p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">{log.action}</span>
                    <span className="text-slate-400 font-mono text-[10px]">{log.timestamp.split(' ')[1]}</span>
                  </div>
                  <p className="text-slate-600 truncate">{log.targetName}</p>
                  <p className="text-slate-400 text-[11px]">By: {log.adminName}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Recorded in this admin session's audit log
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
