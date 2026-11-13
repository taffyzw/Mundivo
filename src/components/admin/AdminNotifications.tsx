import React, { useState } from 'react';
import {
  Bell,
  Send,
  Users,
  CheckCircle2,
  Calendar,
  Sparkles,
  MessageSquare,
  Clock,
  Radio,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminNotifications: React.FC = () => {
  const { announcements, sendAnnouncement, allUsers } = useApp();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<'all' | 'farmers' | 'investors' | 'buyers'>('all');
  const [isSending, setIsSending] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    setIsSending(true);
    sendAnnouncement(title.trim(), message.trim(), audience);
    setTitle('');
    setMessage('');
    setIsSending(false);
  };

  const recipientCount =
    audience === 'all'
      ? allUsers.length
      : allUsers.filter(u => u.role === audience.slice(0, -1)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-5 h-5 text-rose-600" />
            Platform Announcements & Broadcasts
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Publish platform-wide policy notices, seasonal harvest alerts, Agritex advisories, and system updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            📢 {announcements.length} Broadcasts Sent
          </span>
        </div>
      </div>

      {/* Broadcast Composer */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
          <Send className="w-4 h-4 text-emerald-600" />
          Compose High-Priority Announcement
        </h3>

        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Announcement Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. 2026 Winter Wheat Contracting Notice & GMB Minimum Floor Prices"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50 font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Target Audience <span className="text-rose-500">*</span>
              </label>
              <select
                value={audience}
                onChange={e => setAudience(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
              >
                <option value="all">🌐 All Registered Users ({allUsers.length} recipients)</option>
                <option value="farmers">🌾 Farmers Only ({allUsers.filter(u => u.role === 'farmer').length} recipients)</option>
                <option value="investors">💼 Investors Only ({allUsers.filter(u => u.role === 'investor').length} recipients)</option>
                <option value="buyers">🛒 Produce Buyers Only ({allUsers.filter(u => u.role === 'buyer').length} recipients)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Delivery Priority
              </label>
              <div className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 font-semibold flex items-center justify-between">
                <span>⚡ In-App Notification Banner (push delivery not configured)</span>
                <span className="text-emerald-700 font-bold">Instant</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Message Body <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={4}
              placeholder="Write announcement details with clear dates, policy guidelines, and contact instructions..."
              className="w-full p-4 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50 resize-none text-slate-800"
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Broadcasting to <strong className="text-slate-900">{recipientCount}</strong> active user inboxes.
            </span>

            <button
              type="submit"
              disabled={isSending || !title.trim() || !message.trim()}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Broadcast Announcement
            </button>
          </div>
        </form>
      </div>

      {/* Broadcast History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-base">Broadcast History & Audit</h3>
        </div>

        <div className="divide-y divide-slate-100">
          {announcements.map(ann => (
            <div key={ann.id} className="p-5 space-y-2 hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">{ann.title}</h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                    Audience: {ann.audience}
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono">{ann.sentAt}</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                {ann.message}
              </p>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Author: {ann.sentBy}</span>
                <span className="font-medium text-emerald-700">Delivered to {ann.recipientCount} accounts</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
