import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Users,
  ShoppingBag,
  MapPin,
  Calendar,
  Layers,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useApp } from '../../context/AppContext';

export const AdminAnalytics: React.FC = () => {
  const { allUsers, opportunities, products, pledges } = useApp();
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | '1y'>('90d');

  // Funding Trend Mock Series
  const fundingData = [
    { month: 'Jan', requested: 45000, raised: 32000, pledges: 28000 },
    { month: 'Feb', requested: 62000, raised: 48000, pledges: 45000 },
    { month: 'Mar', requested: 85000, raised: 71000, pledges: 68000 },
    { month: 'Apr', requested: 110000, raised: 94000, pledges: 89000 },
    { month: 'May', requested: 145000, raised: 125000, pledges: 120000 },
    { month: 'Jun', requested: 195000, raised: 172000, pledges: 165000 },
  ];

  // User distribution data
  const userRolesData = [
    { name: 'Farmers', count: allUsers.filter(u => u.role === 'farmer').length, color: '#10b981' },
    { name: 'Investors', count: allUsers.filter(u => u.role === 'investor').length, color: '#3b82f6' },
    { name: 'Buyers', count: allUsers.filter(u => u.role === 'buyer').length, color: '#a855f7' },
  ];

  // Province investment allocation
  const provinceData = [
    { province: 'Mashonaland Central', capital: 84000, farms: 14 },
    { province: 'Mashonaland West', capital: 72000, farms: 12 },
    { province: 'Mashonaland East', capital: 55000, farms: 9 },
    { province: 'Midlands', capital: 46000, farms: 8 },
    { province: 'Manicaland', capital: 38000, farms: 6 },
    { province: 'Masvingo', capital: 29000, farms: 5 },
  ];

  // Crop sector distribution
  const sectorData = [
    { name: 'Grains & Maize', value: 42, color: '#10b981' },
    { name: 'Horticulture & Berries', value: 28, color: '#06b6d4' },
    { name: 'Poultry & Layers', value: 18, color: '#f59e0b' },
    { name: 'Livestock & Feedlot', value: 12, color: '#8b5cf6' },
  ];

  const totalCapitalTarget = opportunities.reduce((acc, o) => acc + o.fundingRequired, 0);
  const totalCapitalRaised = opportunities.reduce((acc, o) => acc + o.amountRaised, 0);
  const totalPledged = pledges.reduce((acc, p) => acc + p.amount, 0);
  const fundedPercent = totalCapitalTarget > 0
    ? Math.round((totalCapitalRaised / totalCapitalTarget) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            Platform Financial & Growth Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Headline totals use current platform records. Trend, provincial and crop charts use illustrative demo series until a reporting backend is connected.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['30d', '90d', '1y'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeRange === range
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {range.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Top Financial Stat Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Capital Deployed to Date</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">${totalCapitalRaised.toLocaleString()}</span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5" /> {fundedPercent}% funded
            </span>
          </div>
          <span className="text-xs text-slate-500 mt-1 block">Out of ${totalCapitalTarget.toLocaleString()} total target</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Active Investor Pledges</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-700">${totalPledged.toLocaleString()}</span>
            <span className="text-xs text-blue-600 font-semibold">{pledges.length} Active Escrow Pledges</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 block">Average ticket size: $4,200</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Match-to-Investment Conversion</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-700">68.4%</span>
            <span className="text-xs text-purple-600 font-semibold">Tinder Swipe Match Velocity</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 block">Average time to term sheet: 4.2 days</span>
        </div>
      </div>

      {/* Chart 1: Capital Mobilization Velocity */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Agricultural Capital Mobilization (USD)</h3>
            <p className="text-xs text-slate-500">Monthly breakdown of capital requested vs raised vs executed pledges</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            High Liquidity
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={fundingData}>
              <defs>
                <linearGradient id="colorRaised" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorPledges" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={val => `$${val / 1000}k`} />
              <Tooltip formatter={(value: any) => [`$${Number(value).toLocaleString()}`, '']} />
              <Legend verticalAlign="top" height={36} />
              <Area type="monotone" dataKey="raised" name="Capital Disbursed" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRaised)" />
              <Area type="monotone" dataKey="pledges" name="Investor Pledges" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPledges)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Columns: Provincial Distribution & Sector Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Provincial Distribution Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Provincial Capital Allocation</h3>
            <p className="text-xs text-slate-500">Total capital deployed across Zimbabwean agricultural provinces</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={provinceData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={v => `$${v / 1000}k`} />
                <YAxis dataKey="province" type="category" stroke="#94a3b8" fontSize={11} width={110} tickLine={false} />
                <Tooltip formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Capital']} />
                <Bar dataKey="capital" fill="#059669" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Agricultural Sector Share Donut */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Sector Allocation Share</h3>
            <p className="text-xs text-slate-500">Distribution of financed hectarage by crop and livestock category</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sectorData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sectorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => [`${val}%`, 'Share']} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
