import React, { useState } from 'react';
import {
  User as UserIcon,
  MapPin,
  Phone,
  Mail,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  MessageSquare,
  LayoutDashboard,
  Bell,
  Heart,
  Shield,
  ChevronRight,
  Settings,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { UserRole } from '../../types';
import { VerificationBadge } from '../common/VerificationBadge';
import { FarmerDocumentsPanel } from '../dashboard/FarmerDocumentsPanel';
import { AppearanceSettings } from '../settings/AppearanceSettings';

export const ProfileView: React.FC = () => {
  const {
    currentUser,
    setCurrentUser,
    switchUserRole,
    currentRole,
    showToast,
    setActiveTab,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    messages,
    matches,
    pledges,
  } = useApp();

  const [activeSubSection, setActiveSubSection] = useState<
    'overview' | 'messages' | 'notifications' | 'verification' | 'edit_profile'
  >('overview');

  const [name, setName] = useState(currentUser.name);
  const [phone, setPhone] = useState(currentUser.phone);
  const [city, setCity] = useState(currentUser.city);
  const [bio, setBio] = useState(currentUser.bio);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);

  const locationLabel = currentUser.city && currentUser.city.trim().toLowerCase() !== 'zimbabwe'
    ? `${currentUser.city}, Zimbabwe`
    : 'Zimbabwe';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProfile) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setProfileSaveError('Enter your full name before saving.');
      return;
    }

    setIsSavingProfile(true);
    setProfileSaveError(null);

    const nameParts = trimmedName.split(/\s+/);
    const firstName = nameParts[0] || trimmedName;
    const lastName = nameParts.slice(1).join(' ');

    try {
      // Phone, city and bio have no guaranteed columns in the shared
      // `profiles` table, so persist the editable profile in the authenticated
      // user's metadata. This is server-backed and survives refreshes without
      // assuming a database schema that the repository cannot verify.
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: trimmedName,
          first_name: firstName,
          last_name: lastName,
          phone: phone.trim(),
          city: city.trim(),
          bio: bio?.trim() || '',
        },
      });

      if (error) throw error;

      // Keep the shared profile row in sync where the owner-update policy
      // permits it. The auth metadata above is the authoritative fallback.
      void supabase
        .from('profiles')
        .update({ first_name: firstName, last_name: lastName })
        .eq('id', currentUser.id)
        .then(({ error: profileError }) => {
          if (profileError) {
            console.warn('Profile row name sync was rejected:', profileError.message);
          }
        });

      setCurrentUser({
        ...currentUser,
        name: trimmedName,
        phone: phone.trim(),
        city: city.trim(),
        bio: bio?.trim() || '',
      });
      showToast('Profile information updated in your account.', 'success');
    } catch (error) {
      console.error('Unable to save profile details:', error);
      setProfileSaveError('We could not save your profile. Check your connection and try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div id="profile-view-page" className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* 1. Profile Header Card */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="relative">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl object-cover border-2 border-[#1B3C2B] shadow-xs"
          />
          <span className="absolute -bottom-1 -right-1 p-1 bg-[#1B3C2B] text-[#E5E0CE] rounded-full">
            <CheckCircle2 size={14} />
          </span>
        </div>

        <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl sm:text-2xl font-black text-[#1B3C2B] truncate">{currentUser.name}</h1>
              {currentUser.demoData && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                  DEMO
                </span>
              )}
            </div>
            {currentUser.verificationStatus === 'verified' || currentUser.verified ? (
              <VerificationBadge
                type={currentUser.role === 'farmer' ? 'verified_farmer' : 'verified_investor'}
                size="sm"
              />
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Verification pending
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-stone-600 font-medium line-clamp-2">{currentUser.bio}</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3.5 text-xs text-stone-500 font-medium pt-1">
            <span className="flex items-center gap-1">
              <MapPin size={13} className="text-[#6F8B5E]" />
              <span>{locationLabel}</span>
            </span>
            <span className="flex items-center gap-1">
              <Phone size={13} className="text-stone-400" />
              <span>{currentUser.phone || 'Phone not set'}</span>
            </span>
            <span className="flex items-center gap-1">
              <Mail size={13} className="text-stone-400" />
              <span>{currentUser.email}</span>
            </span>
          </div>
        </div>

        <div className="flex sm:flex-col gap-2">
          <button
            onClick={() => setActiveSubSection(activeSubSection === 'edit_profile' ? 'overview' : 'edit_profile')}
            className="px-3.5 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-700 transition-colors flex items-center gap-1.5"
          >
            <Settings size={13} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* 2. Secondary Features Hub (Cards & Shortcuts) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {/* Role Portal Shortcut */}
        <button
          onClick={() => {
            if (currentRole === 'farmer') setActiveTab('farmer-dashboard');
            else if (currentRole === 'investor') setActiveTab('investor-dashboard');
            else if (currentRole === 'buyer') setActiveTab('buyer-dashboard');
            else setActiveTab('admin');
          }}
          className="p-3.5 sm:p-4 rounded-2xl bg-white border border-stone-200 hover:border-[#1B3C2B] shadow-2xs hover:shadow-md transition-all text-left space-y-2 group"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 text-[#1B3C2B] flex items-center justify-center group-hover:scale-105 transition-transform">
            <LayoutDashboard size={17} />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-900 block capitalize truncate">
              {currentRole} Portal
            </span>
            <span className="text-[10px] text-stone-500">Dashboard</span>
          </div>
        </button>

        {/* Matches Shortcut */}
        <button
          onClick={() => setActiveTab('matches')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white border border-stone-200 hover:border-[#1B3C2B] shadow-2xs hover:shadow-md transition-all text-left space-y-2 group relative"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Heart size={17} className="fill-rose-500 text-rose-500" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-900 block">Matches</span>
              {matches.length > 0 && (
                <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.2 rounded-full">
                  {matches.length}
                </span>
              )}
            </div>
            <span className="text-[10px] text-stone-500">Mutual connections</span>
          </div>
        </button>

        {/* Messages Shortcut */}
        <button
          onClick={() => setActiveTab('messages')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white border border-stone-200 hover:border-[#1B3C2B] shadow-2xs hover:shadow-md transition-all text-left space-y-2 group relative"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
            <MessageSquare size={17} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-900 block">Messages</span>
              {messages.length > 0 && (
                <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded-full">
                  {messages.length}
                </span>
              )}
            </div>
            <span className="text-[10px] text-stone-500">Direct chats</span>
          </div>
        </button>

        {/* Notifications Shortcut */}
        <button
          onClick={() => setActiveSubSection(activeSubSection === 'notifications' ? 'overview' : 'notifications')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white border border-stone-200 hover:border-[#1B3C2B] shadow-2xs hover:shadow-md transition-all text-left space-y-2 group relative"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Bell size={17} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-900 block">Notifications</span>
              {unreadNotificationsCount > 0 && (
                <span className="text-[10px] bg-[#B65C45] text-white font-bold px-1.5 py-0.2 rounded-full">
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
            <span className="text-[10px] text-stone-500">Alerts & updates</span>
          </div>
        </button>

        {/* Land Verification Shortcut */}
        <button
          onClick={() => setActiveSubSection(activeSubSection === 'verification' ? 'overview' : 'verification')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white border border-stone-200 hover:border-[#1B3C2B] shadow-2xs hover:shadow-md transition-all text-left space-y-2 group"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EFEADF] text-[#476A43] flex items-center justify-center group-hover:scale-105 transition-transform">
            <FileText size={17} />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-900 block">KYC / Tenure</span>
            <span className="text-[10px] text-stone-500">Verification</span>
          </div>
        </button>
      </div>

      <AppearanceSettings />

      {/* 3. Authorized workspace summary */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#1B3C2B] text-white shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#C49A6C]" />
            <h3 className="text-sm font-bold text-[#E5E0CE]">Authorized Workspace</h3>
          </div>
          <span className="text-[11px] text-stone-300 font-semibold">
            Active: <strong className="text-white capitalize">{currentRole}</strong>
          </span>
        </div>
        <p className="text-xs text-[#EFEADF]/80">
          A signed-in session stays in the role assigned to its account. Sign in with a different account to use another workspace.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {[
            { role: 'farmer', label: '🌾 Farmer', desc: 'Producer workspace' },
            { role: 'investor', label: '💼 Investor', desc: 'Investment workspace' },
            { role: 'buyer', label: '🛒 Buyer', desc: 'Sourcing workspace' },
            { role: 'admin', label: '🛡️ Admin', desc: 'Administration' },
          ].map((item) => (
            <button
              key={item.role}
              onClick={() => switchUserRole(item.role as UserRole)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                currentRole === item.role
                  ? 'border-[#E5E0CE] bg-white/20 ring-2 ring-[#E5E0CE] text-white'
                  : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              <span className="text-xs font-bold block">{item.label}</span>
              <span className="text-[10px] text-stone-300">{item.desc}</span>
            </button>
          ))}
        </div>

        {currentRole === 'admin' && (
          <div className="pt-2 flex justify-end">
            <button
              onClick={() => setActiveTab('admin')}
              className="px-4 py-2 rounded-xl bg-white text-[#1B3C2B] font-bold text-xs hover:bg-[#EFEADF] transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Shield size={14} className="text-emerald-700" />
              Open Super Admin Operations Console
            </button>
          </div>
        )}
      </div>

      {/* 4. Sub-Sections (Notifications / Verification / Edit Profile) */}
      {activeSubSection === 'notifications' && (
        <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-sm space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Bell size={16} className="text-amber-600" />
              Notifications & Platform Alerts
            </h3>
            <span className="text-xs text-stone-400">{unreadNotificationsCount} unread</span>
          </div>

          <div className="divide-y divide-stone-100">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => {
                  markNotificationAsRead(notif.id);
                  if (notif.linkTab) setActiveTab(notif.linkTab);
                }}
                className={`py-3 px-2 rounded-xl cursor-pointer hover:bg-stone-50 transition-colors ${
                  !notif.read ? 'bg-[#EFEADF]/70' : ''
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-stone-800">{notif.title}</span>
                  <span className="text-[10px] text-stone-400">{notif.timestamp}</span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">{notif.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubSection === 'verification' && (
        currentRole === 'farmer' ? (
          <FarmerDocumentsPanel />
        ) : (
          <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-sm space-y-3 animate-in fade-in duration-150">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <FileText size={16} className="text-[#476A43]" />
              KYC & Verification
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Verification documents are only uploaded from a farmer account. For investor or buyer verification,
              contact Mundivo support. No document is marked verified until an authorised reviewer records that
              decision in the database.
            </p>
          </div>
        )
      )}

      {activeSubSection === 'edit_profile' && (
        <form onSubmit={handleSaveProfile} className="p-6 rounded-3xl bg-white border border-stone-200 shadow-sm space-y-4 animate-in fade-in duration-150">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-bold text-stone-900 text-sm">Edit Personal Details</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1B3C2B]"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1B3C2B]"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700">City / Province</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1B3C2B]"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700">Bio / Focus</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#1B3C2B] resize-none"
              />
            </div>
          </div>

          {profileSaveError && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {profileSaveError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveSubSection('overview')}
              disabled={isSavingProfile}
              className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingProfile}
              className="px-5 py-2 rounded-xl bg-[#1B3C2B] text-white font-bold text-xs hover:bg-[#142E21] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingProfile ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
