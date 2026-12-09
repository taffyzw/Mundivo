import React, { useState } from 'react';
import { Search, RefreshCw, MapPin, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { User } from '../../types';

export const UserDiscovery: React.FC = () => {
  const {
    discoveredUsers,
    discoveryLoadState,
    discoveryLoadError,
    refreshDiscoveryProfiles,
  } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'farmer' | 'investor'>('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const handleSearch = () => {
    void refreshDiscoveryProfiles({ search: search.trim(), role: roleFilter });
  };

  const handleRefresh = () => {
    void refreshDiscoveryProfiles({ search: search.trim(), role: roleFilter });
  };

  return (
    <div id="user-discovery-panel" className="w-full max-w-4xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-stone-400" />
          <input
            id="user-discovery-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch();
            }}
            placeholder="Search by name or location"
            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F7F2E7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B]"
          />
        </div>

        <select
          id="user-discovery-role-filter"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value as 'all' | 'farmer' | 'investor')}
          className="px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F7F2E7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B]"
        >
          <option value="all">All roles</option>
          <option value="farmer">Farmers</option>
          <option value="investor">Investors</option>
        </select>

        <button
          type="button"
          onClick={handleSearch}
          disabled={discoveryLoadState === 'loading'}
          className="px-4 py-2.5 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white text-sm font-bold disabled:opacity-60"
        >
          Search
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={discoveryLoadState === 'loading'}
          className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-[#EFEADF] text-[#1B3C2B] text-sm font-bold disabled:opacity-60 flex items-center gap-2"
        >
          <RefreshCw size={15} className={discoveryLoadState === 'loading' ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {discoveryLoadState === 'loading' && (
        <p className="text-sm text-stone-500 font-medium">Loading shared profiles…</p>
      )}

      {discoveryLoadState === 'error' && (
        <p className="text-sm text-rose-700 font-medium">
          Shared profiles could not be loaded. {discoveryLoadError}
        </p>
      )}

      {discoveryLoadState !== 'loading' && discoveredUsers.length === 0 && (
        <div id="user-discovery-empty" className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-3">
          <Users size={28} className="mx-auto text-stone-400" />
          <h3 className="text-lg font-bold text-[#1B3C2B]">No shared profiles found</h3>
          <p className="text-sm text-stone-500">
            No active farmer or investor profiles match this search. Demo accounts are not shown as real users.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {discoveredUsers.map((user) => (
          <button
            key={user.id}
            type="button"
            onClick={() => setSelectedUser(user)}
            className="text-left rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-3">
              <img
                src={user.avatar}
                alt={user.name}
                className="h-12 w-12 rounded-full object-cover border border-gray-200"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-[#1B3C2B] truncate">{user.name}</p>
                  {user.demoData && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                      DEMO
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-500 capitalize">{user.role}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-stone-500">
              <MapPin size={13} />
              <span className="truncate">{user.city}</span>
            </div>
            {user.bio && (
              <p className="mt-2 text-xs text-stone-600 line-clamp-2">{user.bio}</p>
            )}
            <div className="mt-3 flex items-center gap-2 text-[11px] font-bold">
              {user.verified ? (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <ShieldCheck size={13} />
                  Verified
                </span>
              ) : (
                <span className="text-stone-400">Verification pending</span>
              )}
            </div>
          </button>
        ))}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={selectedUser.avatar}
                alt={selectedUser.name}
                className="h-14 w-14 rounded-full object-cover border border-gray-200"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-lg font-bold text-[#1B3C2B]">{selectedUser.name}</h3>
                  {selectedUser.demoData && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                      DEMO
                    </span>
                  )}
                </div>
                <p className="text-sm text-stone-500 capitalize">{selectedUser.role} · {selectedUser.city}</p>
              </div>
            </div>
            {selectedUser.bio && <p className="text-sm text-stone-600">{selectedUser.bio}</p>}
            <p className="text-xs text-stone-500">
              {selectedUser.verified ? 'Verified profile' : 'Verification pending'}
            </p>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="w-full rounded-xl bg-[#1B3C2B] py-2.5 text-sm font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};