import React, { useState } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'motion/react';
import {
  Heart,
  X,
  MapPin,
  DollarSign,
  RotateCcw,
  Sparkles,
  Info,
  Building,
  CheckCircle2,
  Users,
  Sprout,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InvestmentOpportunity, InvestorCard } from '../../types';
import { MatchesPage } from '../matches/MatchesPage';
import { InvestorDetailModal } from './InvestorDetailModal';
import { UserDiscovery } from './UserDiscovery';

export const SwipeDiscovery: React.FC = () => {
  const {
    currentRole,
    opportunities,
    activeSwipeIndex,
    handleSwipe,
    resetSwipes,
    investorCards,
    activeInvestorSwipeIndex,
    handleInvestorSwipe,
    resetInvestorSwipes,
    setSelectedOpportunity,
    setSelectedInvestor,
    matches,
    isAuthenticated,
    setIsAuthModalOpen,
    switchUserRole,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'deck' | 'matches' | 'people'>('deck');

  if (activeSubTab === 'matches') {
    if (!isAuthenticated) {
      return (
        <div className="min-h-[60vh] grid place-items-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-xl p-8 text-center space-y-4">
            <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-[var(--surface-muted)] text-[var(--heading)]"><Heart size={23} /></div>
            <h1 className="text-xl font-black text-[var(--heading)]">Sign in to see your matches</h1>
            <p className="text-sm text-[var(--text-muted)]">Matches, conversations and notifications are private to the account that owns them.</p>
            <button onClick={() => setIsAuthModalOpen(true)} className="w-full rounded-xl bg-[var(--primary)] py-3 text-sm font-bold text-[var(--on-primary)]">Sign in or create an account</button>
            <button onClick={() => setActiveSubTab('deck')} className="text-xs font-bold text-[var(--text-muted)]">Keep browsing farms</button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Sub-tab Navigation */}
        <div className="flex items-center justify-center pt-2">
          <div className="inline-flex p-1 bg-[var(--surface-muted)] border border-[var(--border-subtle)] rounded-2xl">
            <button
              id="subtab-discover-btn"
              onClick={() => setActiveSubTab('deck')}
              className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all"
            >
              ❤️ Discover
            </button>
            <button
              id="subtab-matches-btn"
              onClick={() => setActiveSubTab('matches')}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--surface)] text-[var(--heading)] border border-[var(--border)] shadow-xs transition-all flex items-center gap-1.5"
            >
              <span>Matches</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-[10px] font-extrabold">
                {matches.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('people')}
              className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all"
            >
              👥 People
            </button>
          </div>
        </div>

        <MatchesPage />
      </div>
    );
  }

  const isFarmer = currentRole === 'farmer';

  // Investor deck for Farmer; Opportunity deck for Investor & others
  const currentInvestorCard = investorCards[activeInvestorSwipeIndex];
  const nextInvestorCard = investorCards[activeInvestorSwipeIndex + 1];
  const hasMoreInvestors = activeInvestorSwipeIndex < investorCards.length;

  const currentOpp = opportunities[activeSwipeIndex];
  const nextOpp = opportunities[activeSwipeIndex + 1];
  const hasMoreOpps = activeSwipeIndex < opportunities.length;

  const hasMore = isFarmer ? hasMoreInvestors : hasMoreOpps;

  if (activeSubTab === 'people') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-center pt-2">
          <div className="inline-flex p-1 bg-[var(--surface-muted)] border border-[var(--border-subtle)] rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveSubTab('deck')}
              className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all"
            >
              ❤️ Discover
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('people')}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--surface)] text-[var(--heading)] border border-[var(--border)] shadow-xs transition-all"
            >
              👥 People
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('matches')}
              className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all flex items-center gap-1.5"
            >
              <span>Matches</span>
              {matches.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-[10px] font-extrabold">
                  {matches.length}
                </span>
              )}
            </button>
          </div>
        </div>
        <UserDiscovery />
      </div>
    );
  }

  return (
    <div id="swipe-discovery-container" className="flex flex-col items-center justify-center min-h-[calc(100dvh-140px)] p-2 sm:p-6 max-w-md mx-auto w-full">
      {/* Top Header & Sub-tab Switcher */}
      <div className="w-full flex flex-col items-center gap-2 sm:gap-3 mb-3 sm:mb-4 text-center">
        {/* Toggle between Discover & Matches */}
        <div className="inline-flex p-1 bg-[var(--surface-muted)] border border-[var(--border-subtle)] rounded-2xl">
          <button
            id="subtab-discover-active-btn"
            onClick={() => setActiveSubTab('deck')}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-[var(--surface)] text-[var(--heading)] border border-[var(--border)] shadow-xs transition-all"
          >
            ❤️ Discover
          </button>
          <button
            id="subtab-matches-inactive-btn"
            onClick={() => setActiveSubTab('matches')}
            className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all flex items-center gap-1.5"
          >
            <span>Matches</span>
            {matches.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-[10px] font-extrabold">
                {matches.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('people')}
            className="px-5 py-2 rounded-xl text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-strong)] transition-all"
          >
            👥 People
          </button>
        </div>

        {/* Role perspective banner */}
        <div className="w-full flex items-center justify-between px-2">
          <div className="text-left">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--heading)] tracking-tight flex items-center gap-2">
              <span>{isFarmer ? 'Find Investors' : 'Discover Farms'}</span>
            </h1>
            <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
              {isFarmer
                ? 'Swipe right to connect with agricultural investors'
                : 'Swipe right to explore farm opportunities'}
            </p>
          </div>

          {/* Quick role toggle pill for easy demonstration */}
          <button
            id="discover-role-toggle-btn"
            onClick={() => switchUserRole(isFarmer ? 'investor' : 'farmer')}
            className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[var(--surface-strong)] hover:bg-[var(--surface-hover)] text-[var(--heading)] border border-[var(--border-strong)] transition-colors shrink-0"
            title="Switch viewing role"
          >
            Viewing as: <strong>{isFarmer ? 'Farmer' : 'Investor'}</strong>
          </button>
        </div>
      </div>

      {/* Swipe Deck Viewport */}
      <div className="relative w-full h-[430px] sm:h-[550px] flex items-center justify-center select-none">
        {hasMore ? (
          <>
            {/* Background Card Preview */}
            {isFarmer && nextInvestorCard && (
              <div className="absolute inset-0 w-full h-full transform scale-95 translate-y-3 opacity-50 pointer-events-none rounded-3xl overflow-hidden bg-[var(--surface)] shadow-md border border-[var(--border)]">
                <img
                  src={nextInvestorCard.avatar}
                  alt={nextInvestorCard.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {!isFarmer && nextOpp && (
              <div className="absolute inset-0 w-full h-full transform scale-95 translate-y-3 opacity-50 pointer-events-none rounded-3xl overflow-hidden bg-[var(--surface)] shadow-md border border-[var(--border)]">
                <img
                  src={nextOpp.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
                  alt={nextOpp.farmName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Active Foreground Card */}
            {isFarmer && currentInvestorCard && (
              <InvestorSwipeCard
                key={currentInvestorCard.id}
                investor={currentInvestorCard}
                onSwipe={(dir) => handleInvestorSwipe(dir, currentInvestorCard)}
                onOpenDetails={() => setSelectedInvestor(currentInvestorCard)}
              />
            )}

            {!isFarmer && currentOpp && (
              <OpportunitySwipeCard
                key={currentOpp.id}
                opportunity={currentOpp}
                onSwipe={(dir) => handleSwipe(dir, currentOpp)}
                onOpenDetails={() => setSelectedOpportunity(currentOpp)}
              />
            )}
          </>
        ) : (
          /* Empty / Deck Finished State */
          <div
            id="empty-deck-card"
            className="w-full h-full flex flex-col items-center justify-center p-8 rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-xl text-center space-y-4"
          >
            <div className="w-16 h-16 rounded-full bg-[var(--surface-strong)] text-[var(--heading)] flex items-center justify-center mx-auto shadow-inner">
              <Sparkles size={30} className="text-[var(--accent)] fill-[var(--accent)]" />
            </div>

            <div className="space-y-1.5 max-w-xs mx-auto">
              <h3 className="text-xl font-bold text-[var(--heading)]">
                {isFarmer
                  ? investorCards.length === 0
                    ? 'No Investor Profiles Available'
                    : 'All Investors Reviewed'
                  : 'All Farms Reviewed'}
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-medium leading-relaxed">
                {isFarmer
                  ? investorCards.length === 0
                    ? 'No real investor profiles are currently available. Demonstration profiles are not shown as registered users.'
                    : "You've seen all potential investors for now. Refresh to review again or check your matches!"
                  : "You've reviewed all active farm opportunities. Refresh to view again or check your matches!"}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 w-full max-w-xs pt-2">
              <button
                id="reset-swipes-deck-btn"
                onClick={() => (isFarmer ? resetInvestorSwipes() : resetSwipes())}
                className="w-full py-3 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <RotateCcw size={16} />
                <span>Refresh Cards</span>
              </button>

              <button
                id="view-matches-from-empty-btn"
                onClick={() => setActiveSubTab('matches')}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] text-[var(--heading)] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>View Matches ({matches.length})</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Swipe Action Buttons */}
      {hasMore && (
        <div id="swipe-action-controls" className="flex items-center justify-center gap-4 sm:gap-6 mt-3 sm:mt-4 w-full max-w-xs">
          {/* Skip / Pass Button (Left) */}
          <button
            id="btn-swipe-pass"
            onClick={() => {
              if (isFarmer && currentInvestorCard) handleInvestorSwipe('pass', currentInvestorCard);
              if (!isFarmer && currentOpp) handleSwipe('pass', currentOpp);
            }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[var(--surface)] hover:bg-[color-mix(in_srgb,var(--danger)_12%,var(--surface))] border-2 border-[color-mix(in_srgb,var(--danger)_55%,transparent)] text-[var(--danger)] flex items-center justify-center shadow-md hover:shadow-lg transition-transform active:scale-90"
            title="Pass ❌ (Swipe Left)"
          >
            <X size={24} strokeWidth={2.5} className="sm:h-[26px] sm:w-[26px]" />
          </button>

          {/* View Profile / Details Button */}
          <button
            id="btn-swipe-profile"
            onClick={() => {
              if (isFarmer && currentInvestorCard) setSelectedInvestor(currentInvestorCard);
              if (!isFarmer && currentOpp) setSelectedOpportunity(currentOpp);
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center shadow-xs transition-transform active:scale-90"
            title="Tap card to view full profile"
          >
            <Info size={18} className="sm:h-5 sm:w-5" />
          </button>

          {/* Like / Interested Button (Right) */}
          <button
            id="btn-swipe-like"
            onClick={() => {
              if (isFarmer && currentInvestorCard) handleInvestorSwipe('like', currentInvestorCard);
              if (!isFarmer && currentOpp) handleSwipe('like', currentOpp);
            }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] flex items-center justify-center shadow-lg shadow-[#1B3C2B]/30 hover:shadow-xl transition-transform active:scale-90"
            title="Interested ❤️ (Swipe Right)"
          >
            <Heart size={24} className="fill-current sm:h-[26px] sm:w-[26px]" />
          </button>
        </div>
      )}
    </div>
  );
};

/* =========================================================================
   FARMER CARD COMPONENT (Viewed by Investors)
   Card shows ONLY the most important information:
   - Photo
   - Name/Farm name
   - Location
   - Farming category
   - Funding required
   - Short description
   ========================================================================= */
interface OpportunitySwipeCardProps {
  opportunity: InvestmentOpportunity;
  onSwipe: (dir: 'like' | 'pass') => void;
  onOpenDetails: () => void;
}

const OpportunitySwipeCard: React.FC<OpportunitySwipeCardProps> = ({
  opportunity,
  onSwipe,
  onOpenDetails,
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const opacity = useTransform(x, [-250, -150, 0, 150, 250], [0, 1, 1, 1, 0]);

  // Swipe Stamp Feedback
  const likeOpacity = useTransform(x, [15, 90], [0, 1]);
  const passOpacity = useTransform(x, [-15, -90], [0, 1]);

  const handleDragEnd = (_: any, info: any) => {
    if (info.offset.x > 100) {
      onSwipe('like');
    } else if (info.offset.x < -100) {
      onSwipe('pass');
    }
  };

  return (
    <motion.div
      id={`card-opportunity-${opportunity.id}`}
      style={{ x, y, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      onDragEnd={handleDragEnd}
      onClick={onOpenDetails}
      className="absolute inset-0 w-full h-full bg-[var(--surface)] rounded-3xl shadow-xl border border-[var(--border)] overflow-hidden cursor-grab active:cursor-grabbing flex flex-col"
    >
      {/* Swipe Badges */}
      <motion.div
        style={{ opacity: likeOpacity }}
        className="absolute top-6 right-6 z-30 px-3.5 py-1.5 border-3 border-[var(--primary)] text-[var(--primary)] font-black rounded-xl text-xl uppercase tracking-wider rotate-12 bg-[var(--surface)] shadow-md pointer-events-none"
      >
        INTERESTED ❤️
      </motion.div>

      <motion.div
        style={{ opacity: passOpacity }}
        className="absolute top-6 left-6 z-30 px-3.5 py-1.5 border-3 border-[var(--danger)] text-[var(--danger)] font-black rounded-xl text-xl uppercase tracking-wider -rotate-12 bg-[var(--surface)] shadow-md pointer-events-none"
      >
        PASS ❌
      </motion.div>

      {/* Main Farm Photo with Hero Overlay */}
      <div className="relative h-56 sm:h-72 w-full shrink-0 bg-stone-900">
        <img
          src={opportunity.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
          alt={opportunity.farmName}
          className="w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

        {/* Category Tag on top of photo */}
        <div className="absolute top-4 left-4 z-10">
          <span className="px-3 py-1 rounded-full bg-[#0E110F]/70 backdrop-blur-md text-[#FFFDF5] text-xs font-bold border border-white/25">
            🌱 {opportunity.category}
          </span>
        </div>

        {/* Bottom Hero Info on Image */}
        <div className="absolute bottom-3 left-4 right-4 text-white pointer-events-none">
          <h2 className="text-xl sm:text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-md">
            {opportunity.farmName}
          </h2>
          <p className="text-xs text-stone-200 flex items-center gap-1 mt-1 font-medium">
            <MapPin size={13} className="text-[#6F8B5E] shrink-0" />
            <span>{opportunity.location}</span>
          </p>
        </div>
      </div>

      {/* Simple Card Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-[var(--surface-muted)]">
        {/* Key Info: Funding Required & Farmer */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] shadow-2xs">
          <div>
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
              Funding Required
            </span>
            <p className="text-lg font-black text-[var(--heading)] flex items-center gap-1">
              <DollarSign size={16} className="text-[var(--sage)] -ml-1 shrink-0" />
              ${opportunity.fundingRequired.toLocaleString()}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <img
              src={opportunity.farmerAvatar}
              alt={opportunity.farmerName}
              className="w-9 h-9 rounded-full object-cover border-2 border-[var(--border-strong)]"
            />
            <div className="text-right">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--text-strong)] block leading-tight">
                  {opportunity.farmerName}
                </span>
                {opportunity.demoData && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                    DEMO
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[var(--text-muted)] font-medium">Farmer</span>
            </div>
          </div>
        </div>

        {/* Short Description */}
        <p className="text-xs text-[var(--text-muted)] line-clamp-2 sm:line-clamp-3 leading-relaxed font-medium my-2">
          {opportunity.description}
        </p>

        {/* Tap Prompt Footer */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-medium">
          <span className="text-[11px] text-[var(--text-muted)]">Tap card for full farm details</span>
          <span className="text-xs font-bold text-[var(--primary)] flex items-center gap-1">
            <span>View Farm</span>
            <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   INVESTOR CARD COMPONENT (Viewed by Farmers)
   Card shows ONLY the most important information:
   - Photo
   - Name/Firm name
   - Location
   - Investment category
   - Investment range
   - Short description
   ========================================================================= */
interface InvestorSwipeCardProps {
  investor: InvestorCard;
  onSwipe: (dir: 'like' | 'pass') => void;
  onOpenDetails: () => void;
}

const InvestorSwipeCard: React.FC<InvestorSwipeCardProps> = ({
  investor,
  onSwipe,
  onOpenDetails,
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const opacity = useTransform(x, [-250, -150, 0, 150, 250], [0, 1, 1, 1, 0]);

  // Swipe Stamp Feedback
  const likeOpacity = useTransform(x, [15, 90], [0, 1]);
  const passOpacity = useTransform(x, [-15, -90], [0, 1]);

  const handleDragEnd = (_: any, info: any) => {
    if (info.offset.x > 100) {
      onSwipe('like');
    } else if (info.offset.x < -100) {
      onSwipe('pass');
    }
  };

  return (
    <motion.div
      id={`card-investor-${investor.id}`}
      style={{ x, y, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      onDragEnd={handleDragEnd}
      onClick={onOpenDetails}
      className="absolute inset-0 w-full h-full bg-[var(--surface)] rounded-3xl shadow-xl border border-[var(--border)] overflow-hidden cursor-grab active:cursor-grabbing flex flex-col"
    >
      {/* Swipe Badges */}
      <motion.div
        style={{ opacity: likeOpacity }}
        className="absolute top-6 right-6 z-30 px-3.5 py-1.5 border-3 border-[var(--primary)] text-[var(--primary)] font-black rounded-xl text-xl uppercase tracking-wider rotate-12 bg-[var(--surface)] shadow-md pointer-events-none"
      >
        INTERESTED ❤️
      </motion.div>

      <motion.div
        style={{ opacity: passOpacity }}
        className="absolute top-6 left-6 z-30 px-3.5 py-1.5 border-3 border-[var(--danger)] text-[var(--danger)] font-black rounded-xl text-xl uppercase tracking-wider -rotate-12 bg-[var(--surface)] shadow-md pointer-events-none"
      >
        PASS ❌
      </motion.div>

      {/* Main Investor Photo with Hero Overlay */}
      <div className="relative h-56 sm:h-72 w-full shrink-0 bg-stone-900">
        <img
          src={investor.avatar}
          alt={investor.name}
          className="w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

        {/* Verified / Category Tag on top of photo */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#0E110F]/70 backdrop-blur-md text-[#FFFDF5] text-xs font-bold border border-white/25">
            💼 {investor.category}
          </span>
        </div>

        {/* Bottom Hero Info on Image */}
        <div className="absolute bottom-3 left-4 right-4 text-white pointer-events-none">
          <div className="flex items-center gap-1.5">
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-md">
              {investor.name}
            </h2>
            {investor.demoData && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/20 text-[#E5B4A4] border border-[#B65C45]/40 uppercase tracking-wider drop-shadow-md">
                DEMO
              </span>
            )}
          </div>
          {investor.firmName && (
            <p className="text-xs text-[#E5E0CE] font-semibold flex items-center gap-1 mt-0.5">
              <Building size={12} />
              <span>{investor.firmName}</span>
            </p>
          )}
          <p className="text-xs text-stone-200 flex items-center gap-1 mt-0.5 font-medium">
            <MapPin size={13} className="text-[#6F8B5E] shrink-0" />
            <span>{investor.location}</span>
          </p>
        </div>
      </div>

      {/* Simple Card Details */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-[var(--surface-muted)]">
        {/* Key Info: Investment Range */}
        <div className="p-3.5 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] shadow-2xs">
          <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
            Investment Range
          </span>
          <p className="text-xl font-black text-[var(--heading)] flex items-center gap-1.5 mt-1 leading-none">
            <DollarSign size={18} className="text-[var(--sage)] -ml-1 shrink-0" />
            {investor.investmentRange}
          </p>
        </div>

        {/* Short Description */}
        <p className="text-xs text-[var(--text-muted)] line-clamp-2 sm:line-clamp-3 leading-relaxed font-medium my-2">
          {investor.description}
        </p>

        {/* Tap Prompt Footer */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-medium">
          <span className="text-[11px] text-[var(--text-muted)]">Tap card for full investor profile</span>
          <span className="text-xs font-bold text-[var(--primary)] flex items-center gap-1">
            <span>View Profile</span>
            <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </motion.div>
  );
};
