import React, { useState } from 'react';
import {
  Bot,
  Activity,
  Sparkles,
  AlertTriangle,
  Search,
  ShieldAlert,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminFarmAiMonitoring: React.FC = () => {
  const { farmAiMetrics, showToast } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const sampleRecentAiQueries = [
    {
      id: 'q1',
      user: 'Tendai Moyo',
      role: 'farmer',
      question: 'What is the optimal top dressing fertilizer rate per hectare for SC727 white maize in Mashonaland Central sandy loam?',
      answer: 'For SC727 in sandy loam soils, apply Ammonium Nitrate (AN 34.5% N) at a rate of 250kg-300kg/ha split into two applications at 4-6 weeks after emergence and at tassel initiation...',
      timestamp: '12 mins ago',
      tokens: 284,
      latency: '1.2s',
      status: 'success',
    },
    {
      id: 'q2',
      user: 'Farai Chidzero',
      role: 'investor',
      question: 'What are the historical ROI yield benchmarks for blueberry tunnels under drip fertigation in Mashonaland East?',
      answer: 'Commercial blueberry projects in Zimbabwe (such as Marondera/Goromonzi) typically yield 15-20 tonnes/hectare at maturity with projected net returns of 22-28% p.a. depending on cold-chain logistics...',
      timestamp: '45 mins ago',
      tokens: 340,
      latency: '1.4s',
      status: 'success',
    },
    {
      id: 'q3',
      user: 'Grace Mutasa',
      role: 'farmer',
      question: 'How do I identify and eradicate Fall Armyworm (Spodoptera frugiperda) during the vegetative stage?',
      answer: 'Look for windowed leaves, sawdust-like frass in the plant whorl, and characteristic Y-inverted markings on the caterpillar head. Rotate active ingredients using Emamectin Benzoate or Chlorantraniliprole...',
      timestamp: '2 hours ago',
      tokens: 312,
      latency: '1.1s',
      status: 'success',
    },
  ];

  const filteredQueries = sampleRecentAiQueries.filter(q =>
    q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    q.user.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-5 h-5 text-purple-600" />
            Farm AI & Agronomy Assistant Intelligence
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review recorded Farm AI activity and inspect sample agronomy interactions. The query stream below is illustrative demo data, not a live production log.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => showToast('No server-side Farm AI cache is connected in this deployment.', 'info')}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Flush Cache
          </button>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Gemini Flash Agronomy Active
          </span>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total AI Inferences</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900">{farmAiMetrics.totalQueries.toLocaleString()}</div>
          <span className="text-xs text-slate-500 mt-1 block">{farmAiMetrics.totalConversations.toLocaleString()} conversations recorded</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Uptime & Reliability</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{farmAiMetrics.uptimePercent}%</div>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">Recorded uptime</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Error Rate</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-blue-700">{farmAiMetrics.errorRate}%</div>
          <span className="text-xs text-slate-500 mt-1 block">Failed or rejected AI requests</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Flagged Interactions</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-700">{farmAiMetrics.flaggedInteractions.length}</div>
          <span className="text-xs text-slate-500 mt-1 block">
            {farmAiMetrics.flaggedInteractions.filter(item => item.status === 'pending').length} awaiting review
          </span>
        </div>
      </div>

      {/* Common Agronomy Topics Cloud */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-base">Top Agronomic Subject Distribution</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {farmAiMetrics.topTopics.map(topic => (
            <div key={topic.topic} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <span className="font-bold text-slate-800 text-xs block truncate">{topic.topic}</span>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{topic.count} Queries</span>
                <span className="text-purple-700 font-bold">{topic.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Query Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Sample Agronomy Interaction Examples</h3>
          <div className="w-72 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search user query or topic..."
              className="w-full pl-10 pr-4 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredQueries.map(item => (
            <div key={item.id} className="p-5 hover:bg-slate-50/70 transition-colors space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{item.user}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[10px] uppercase">
                    {item.role}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-slate-400 font-mono text-[11px]">
                  <span>{item.latency}</span>
                  <span>•</span>
                  <span>{item.tokens} tokens</span>
                  <span>•</span>
                  <span>{item.timestamp}</span>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">
                🌾 Q: {item.question}
              </p>
              <p className="text-xs text-slate-600 pl-3 border-l-2 border-purple-400 leading-relaxed">
                🤖 AI: {item.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
