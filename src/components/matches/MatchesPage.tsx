import React, { useState } from 'react';
import {
  Heart,
  MessageSquare,
  Sparkles,
  MapPin,
  DollarSign,
  ArrowRight,
  User,
  Search,
  ExternalLink,
  ChevronRight,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Match, InvestorCard, InvestmentOpportunity } from '../../types';

export const MatchesPage: React.FC = () => {
  const {
    matches,
    currentRole,
    currentUser,
    setActiveTab,
    setActiveThreadId,
    setSelectedOpportunity,
    setSelectedInvestor,
    opportunities,
    investorCards,
    resetSwipes,
    resetInvestorSwipes,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  const filteredMatches = matches.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      m.farmerName.toLowerCase().includes(q) ||
      m.investorName.toLowerCase().includes(q) ||
      m.farmName.toLowerCase().includes(q)
    );
  });

  const handleStartChat = (match: Match) => {
    setActiveThreadId(match.id);
    setActiveTab('messages');
  };

  const handleViewProfile = (match: Match) => {
    if (currentRole === 'farmer') {
      // Find matching investor card or construct one
      const inv = investorCards.find(
        (c) => c.userId === match.investorId || c.name === match.investorName
      );
      if (inv) {
        setSelectedInvestor(inv);
      } else {
        setSelectedInvestor({
          id: `inv_${match.investorId}`,
          userId: match.investorId,
          name: match.investorName,
          firmName: match.farmName,
          avatar: match.investorAvatar,
          location: 'Zimbabwe',
          category: 'Agricultural Growth Financing',
          investmentRange: match.fundingTarget ? `$${match.fundingTarget.toLocaleString()}+` : '$10,000 - $50,000',
          minInvestment: match.fundingTarget || 5000,
          maxInvestment: (match.fundingTarget || 5000) * 5,
          description: 'Verified agricultural partner matched for investment and farm expansion.',
          verified: true,
        });
      }
    } else {
      // Find matching opportunity
      const opp = opportunities.find((o) => o.id === match.opportunityId);
      if (opp) {
        setSelectedOpportunity(opp);
      }
    }
  };

  return (
    <div id="matches-page-container" className="max-w-4xl mx-auto py-4 px-3 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5E0CE] text-[#1B3C2B] text-xs font-bold uppercase tracking-wider mb-2 border border-[#6F8B5E]/40">
            <Sparkles size={13} className="text-[#C49A6C] fill-[#C49A6C]" />
            <span>Mutual Connections</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1B3C2B] tracking-tight">
            Your Matches
          </h1>
          <p className="text-sm text-stone-600 font-medium mt-0.5">
            {currentRole === 'farmer'
              ? 'Investors who liked your farm profile and want to connect.'
              : 'Farms you liked that are open to your investment.'}
          </p>
        </div>

        {/* Quick action back to discover */}
        <button
          id="back-to-swipe-btn"
          onClick={() => setActiveTab('discover')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-bold text-sm shadow-xs transition-transform active:scale-98 self-start sm:self-auto"
        >
          <Heart size={16} className="fill-white" />
          <span>Keep Discovering</span>
        </button>
      </div>

      {/* Search Filter if there are matches */}
      {matches.length > 0 && (
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            id="matches-search-input"
            type="text"
            placeholder="Search matches by name or farm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B3C2B]/20 font-medium placeholder:text-stone-400"
          />
        </div>
      )}

      {/* Matches Grid / List */}
      {filteredMatches.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => {
            const displayName = currentRole === 'farmer' ? match.investorName : match.farmerName;
            const displayTitle = currentRole === 'farmer' ? match.farmName : match.farmName;
            const displayAvatar = currentRole === 'farmer' ? match.investorAvatar : match.farmerAvatar;

            return (
              <div
                key={match.id}
                id={`match-card-${match.id}`}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                {/* Top User Info */}
                <div className="flex items-start gap-3.5">
                  <div className="relative shrink-0">
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#1B3C2B]/20 bg-stone-100"
                    />
                    <span className="absolute -bottom-1 -right-1 p-0.5 bg-[#1B3C2B] text-white rounded-full">
                      <ShieldCheck size={12} />
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-bold text-[#1B3C2B] truncate">
                          {displayName}
                        </h3>
                        {match.demoData && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                            DEMO
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5E0CE] text-[#1B3C2B]">
                        🎉 Matched
                      </span>
                    </div>

                    <p className="text-xs text-stone-600 font-medium truncate mt-0.5">
                      {displayTitle}
                    </p>

                    {match.fundingTarget && (
                      <p className="text-xs text-emerald-800 font-bold flex items-center gap-1 mt-1">
                        <DollarSign size={13} className="text-emerald-700 -ml-0.5" />
                        <span>${match.fundingTarget.toLocaleString()} target</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Match Message Snippet */}
                {match.lastMessageSnippet && (
                  <div className="mt-3 p-2.5 bg-[#F7F2E7] rounded-xl border border-stone-200/80 text-xs text-stone-600 italic line-clamp-1">
                    "{match.lastMessageSnippet}"
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100">
                  <button
                    id={`chat-btn-${match.id}`}
                    onClick={() => handleStartChat(match)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-transform active:scale-98"
                  >
                    <MessageSquare size={15} />
                    <span>Start Chat</span>
                  </button>

                  <button
                    id={`view-profile-btn-${match.id}`}
                    onClick={() => handleViewProfile(match)}
                    className="py-2.5 px-3 rounded-xl bg-white hover:bg-stone-50 text-stone-700 font-bold text-xs border border-stone-200 flex items-center justify-center gap-1 transition-colors"
                  >
                    <span>Profile</span>
                    <ExternalLink size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div
          id="no-matches-container"
          className="bg-white rounded-3xl border border-stone-200 p-8 sm:p-12 text-center space-y-4 shadow-xs"
        >
          <div className="w-16 h-16 rounded-full bg-[#E5E0CE] text-[#1B3C2B] flex items-center justify-center mx-auto shadow-inner">
            <Heart size={28} className="fill-[#1B3C2B]" />
          </div>

          <div className="space-y-1.5 max-w-sm mx-auto">
            <h2 className="text-xl font-bold text-[#1B3C2B]">No Matches Yet</h2>
            <p className="text-xs text-stone-500 font-medium leading-relaxed">
              {currentRole === 'farmer'
                ? 'Swipe right on investors in the Discover deck to find partners who match your farm goals!'
                : 'Swipe right on farm opportunities in the Discover deck to start connecting with farmers!'}
            </p>
          </div>

          <button
            id="start-swiping-empty-btn"
            onClick={() => {
              if (currentRole === 'farmer') resetInvestorSwipes();
              else resetSwipes();
              setActiveTab('discover');
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-bold text-sm shadow-md transition-transform active:scale-95"
          >
            <Heart size={16} className="fill-white" />
            <span>Start Swiping ❤️</span>
          </button>
        </div>
      )}
    </div>
  );
};
