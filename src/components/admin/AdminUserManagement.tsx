import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  Shield,
  ShieldCheck,
  ShieldAlert,
  MoreVertical,
  CheckCircle,
  XCircle,
  AlertTriangle,
  UserCheck,
  UserX,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  ChevronRight,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { User, UserRole, UserAccountStatus, VerificationStatus } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminUserManagement: React.FC = () => {
  const {
    allUsers,
    updateUserStatus,
    updateUserVerification,
    switchUserRole,
    setCurrentUser,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [verificationFilter, setVerificationFilter] = useState<string>('all');

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'activate' | 'flag' | 'verify' | 'unverify';
    user: User;
  } | null>(null);

  // Filtered Users
  const filteredUsers = allUsers.filter(user => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.phone.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || (user.status || 'active') === statusFilter;
    const matchesVerification =
      verificationFilter === 'all' || (user.verificationStatus || (user.verified ? 'verified' : 'unverified')) === verificationFilter;

    return matchesSearch && matchesRole && matchesStatus && matchesVerification;
  });

  const handleConfirmAction = (reason?: string) => {
    if (!confirmAction) return;
    const { type, user } = confirmAction;

    if (type === 'suspend') {
      updateUserStatus(user.id, 'suspended', reason);
    } else if (type === 'activate') {
      updateUserStatus(user.id, 'active');
    } else if (type === 'flag') {
      updateUserStatus(user.id, 'flagged', reason);
    } else if (type === 'verify') {
      updateUserVerification(user.id, 'verified', 'kyc_verified');
    } else if (type === 'unverify') {
      updateUserVerification(user.id, 'unverified');
    }

    setConfirmAction(null);
    if (selectedUser?.id === user.id) {
      setSelectedUser(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            User & Account Management
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage permissions, KYC verification tiers, account statuses, and compliance flags.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700">
            Total Users: <strong>{allUsers.length}</strong>
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700">
            Active: <strong>{allUsers.filter(u => (u.status || 'active') === 'active').length}</strong>
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700">
            Suspended: <strong>{allUsers.filter(u => u.status === 'suspended').length}</strong>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, phone..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
            />
          </div>

          {/* Role Filter */}
          <div>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="all">All Roles (Any)</option>
              <option value="farmer">🌾 Farmers Only</option>
              <option value="investor">💼 Investors Only</option>
              <option value="buyer">🛒 Buyers Only</option>
              <option value="admin">🛡️ Admins Only</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="all">All Account Statuses</option>
              <option value="active">Active Accounts</option>
              <option value="flagged">Flagged Accounts</option>
              <option value="suspended">Suspended Accounts</option>
            </select>
          </div>

          {/* Verification Filter */}
          <div>
            <select
              value={verificationFilter}
              onChange={e => setVerificationFilter(e.target.value)}
              className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="all">All Verification Tiers</option>
              <option value="verified">Verified (KYC Passed)</option>
              <option value="pending">Pending Documents</option>
              <option value="unverified">Unverified (Standard)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">User Profile</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Verification</th>
                <th className="px-6 py-4">Account Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No users found matching your search and filter criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const status = user.status || user.accountStatus || 'active';
                  const isVerified = user.verified || user.verificationStatus === 'verified';

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Profile */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">{user.name}</span>
                            <span className="text-xs text-slate-500 font-mono">{user.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                            user.role === 'farmer'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                              : user.role === 'investor'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200/50'
                              : user.role === 'buyer'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200/50'
                              : 'bg-slate-900 text-white'
                          }`}
                        >
                          {user.role === 'farmer' && '🌾'}
                          {user.role === 'investor' && '💼'}
                          {user.role === 'buyer' && '🛒'}
                          {user.role === 'admin' && '🛡️'}
                          {user.role}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="px-6 py-4 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{user.city}, {user.country}</span>
                        </div>
                      </td>

                      {/* Verification Status */}
                      <td className="px-6 py-4">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verified
                          </span>
                        ) : user.verificationStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/60">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Pending KYC
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                            Unverified
                          </span>
                        )}
                      </td>

                      {/* Account Status */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                            status === 'active'
                              ? 'text-emerald-700 bg-emerald-50'
                              : status === 'suspended'
                              ? 'text-rose-700 bg-rose-50 border border-rose-200'
                              : 'text-amber-700 bg-amber-50 border border-amber-200'
                          }`}
                        >
                          {status === 'active' && '● Active'}
                          {status === 'suspended' && '✕ Suspended'}
                          {status === 'flagged' && '⚠ Flagged'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors title='Inspect Profile'"
                            title="Inspect User Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {status === 'suspended' ? (
                            <button
                              onClick={() => setConfirmAction({ type: 'activate', user })}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs transition-colors"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmAction({ type: 'suspend', user })}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Details Drawer / Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            {/* Drawer Header */}
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <img
                  src={selectedUser.avatar}
                  alt={selectedUser.name}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
                />
                <div>
                  <h3 className="text-lg font-bold">{selectedUser.name}</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedUser.email}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Role</span>
                  <span className="font-bold text-slate-800 capitalize">{selectedUser.role}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Account Status</span>
                  <span className="font-bold text-slate-800 capitalize">{selectedUser.status || 'Active'}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Location</span>
                  <span className="font-bold text-slate-800">{selectedUser.city}, {selectedUser.country}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Phone</span>
                  <span className="font-bold text-slate-800">{selectedUser.phone}</span>
                </div>
              </div>

              {selectedUser.bio && (
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Bio / Profile Summary</h4>
                  <p className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-100 leading-relaxed">
                    {selectedUser.bio}
                  </p>
                </div>
              )}

              {/* Badges */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Platform Badges</h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedUser.badges || ['standard_account']).map(badge => (
                    <span key={badge} className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      🏅 {badge.replace('_', ' ').toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>

              {/* Administrative Actions */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Administrative Controls</h4>
                <div className="grid grid-cols-2 gap-2">
                  {selectedUser.verified ? (
                    <button
                      onClick={() => setConfirmAction({ type: 'unverify', user: selectedUser })}
                      className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
                    >
                      Revoke Verification
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmAction({ type: 'verify', user: selectedUser })}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors"
                    >
                      Grant KYC Verified Badge
                    </button>
                  )}

                  <button
                    onClick={() => setConfirmAction({ type: 'flag', user: selectedUser })}
                    className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-xs transition-colors"
                  >
                    Flag for Compliance Review
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <AdminConfirmDialog
          isOpen={true}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmAction.type === 'suspend'
              ? `Suspend User: ${confirmAction.user.name}`
              : confirmAction.type === 'activate'
              ? `Reactivate User: ${confirmAction.user.name}`
              : confirmAction.type === 'flag'
              ? `Flag User for Compliance Review: ${confirmAction.user.name}`
              : confirmAction.type === 'verify'
              ? `Grant KYC Verified Badge: ${confirmAction.user.name}`
              : `Revoke Verification: ${confirmAction.user.name}`
          }
          message={
            confirmAction.type === 'suspend'
              ? 'Suspending this user will immediately lock their marketplace listings, active investment rounds, and chat permissions.'
              : confirmAction.type === 'flag'
              ? 'Flagging this account will display an administrative warning note to moderators during transactions.'
              : 'Please confirm this administrative role update.'
          }
          variant={confirmAction.type === 'suspend' ? 'danger' : 'warning'}
          requireReason={confirmAction.type === 'suspend' || confirmAction.type === 'flag'}
          confirmLabel={
            confirmAction.type === 'suspend'
              ? 'Suspend Account'
              : confirmAction.type === 'activate'
              ? 'Reactivate Account'
              : 'Confirm Action'
          }
        />
      )}
    </div>
  );
};
