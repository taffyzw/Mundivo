import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  PackageCheck,
  PackageSearch,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ZIM_COMMODITY_PRICES } from '../../data/mockData';
import {
  ActivityList,
  DashboardHero,
  KpiCard,
  SectionHeader,
} from './DashboardPrimitives';
import { AGRICULTURE_IMAGES } from '../../lib/agricultureImages';

export const BuyerDashboard: React.FC = () => {
  const { inquiries, currentUser, notifications, setActiveTab, setSelectedProduct, products, markNotificationAsRead } = useApp();
  const supplierCount = new Set(products.map((product) => product.farmerId).filter(Boolean)).size;
  const myNotifications = notifications.filter((notification) => notification.userId === currentUser.id);

  return (
    <div id="buyer-dashboard-view" className="mx-auto w-full max-w-[1500px] space-y-6">
      <DashboardHero
        eyebrow="Buyer workspace"
        title={`Welcome, ${currentUser.name.split(' ')[0]}`}
        description="Direct farm-gate sourcing, produce inquiries and reference commodity benchmarks."
        image={AGRICULTURE_IMAGES.irrigation}
        actions={
          <button type="button" onClick={() => setActiveTab('market')} className="ui-btn ui-btn-accent">
            <ShoppingBag size={16} /> Browse All Produce
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiCard label="Active Inquiries" value={inquiries.length} detail="Purchase requests you have placed" icon={PackageSearch} />
        <KpiCard label="Market Listings" value={products.length} detail="Produce listed across the platform" icon={ShoppingBag} />
        <KpiCard label="Suppliers" value={supplierCount} detail="Distinct farms with active listings" icon={BadgeCheck} />
        <KpiCard label="Benchmarks" value={ZIM_COMMODITY_PRICES.length} detail="Reference prices; confirm before trading" icon={TrendingUp} tone="accent" />
      </div>

      <section>
        <SectionHeader eyebrow="Reference only" title="Commodity benchmarks" action={<span className="text-[11px] text-[var(--text-muted)]">Illustrative prices; not a live exchange feed</span>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ZIM_COMMODITY_PRICES.map((commodity, index) => (
            <div key={`${commodity.commodity}-${index}`} className="ui-card p-4">
              <p className="truncate text-[11px] font-semibold text-[var(--text-muted)]">{commodity.commodity}</p>
              <p className="mt-1 font-display text-base font-semibold text-[var(--text-strong)]">
                ${commodity.priceUsd} <span className="text-[10px] font-normal text-[var(--text-faint)]">/{commodity.unit}</span>
              </p>
              <span className={`ui-badge mt-2 ${commodity.trend.startsWith('+') ? 'text-[var(--sage)]' : 'text-[var(--clay)]'}`}>
                {commodity.trend}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="ui-card p-5 sm:p-6">
          <SectionHeader eyebrow="Sourcing" title="My purchase inquiries & dispatches" action={<span className="text-xs text-[var(--text-muted)]">{inquiries.length} active</span>} />
          {inquiries.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {inquiries.map((inquiry) => (
                <button
                  key={inquiry.id}
                  type="button"
                  onClick={() => {
                    const product = products.find((item) => item.id === inquiry.productId);
                    if (product) setSelectedProduct(product);
                    else setActiveTab('market');
                  }}
                  className="flex w-full items-center justify-between gap-4 py-3.5 text-left"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[var(--text-strong)]">{inquiry.productName}</h3>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Requested {inquiry.quantityRequested} {inquiry.unit} @ ${inquiry.offeredPricePerUnit}/{inquiry.unit}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-faint)]">Delivery: {inquiry.deliveryPreference}</p>
                  </div>
                  <span className="ui-badge shrink-0">{inquiry.status}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="ui-empty space-y-2">
              <PackageCheck size={28} className="mx-auto text-[var(--sage)]" />
              <p>No active produce inquiries placed yet.</p>
              <button type="button" onClick={() => setActiveTab('market')} className="font-bold text-[var(--sage)]">
                Search farm produce in the marketplace →
              </button>
            </div>
          )}
        </section>

        <section>
          <SectionHeader eyebrow="Latest" title="Recent activity" />
          <div className="ui-card p-5">
            <ActivityList
              notifications={myNotifications}
              emptyMessage="No buyer activity has been recorded yet."
              onSelect={(notification) => {
                markNotificationAsRead(notification.id);
                if (notification.linkTab) setActiveTab(notification.linkTab);
              }}
            />
          </div>
        </section>
      </div>

      <button type="button" onClick={() => setActiveTab('market')} className="ui-card flex w-full items-center justify-between gap-3 p-5 text-left">
        <div>
          <p className="ui-eyebrow">Farm Market</p>
          <p className="mt-1 font-display text-lg font-semibold text-[var(--text-strong)]">Source directly from Zimbabwean farms</p>
        </div>
        <ArrowRight size={18} className="shrink-0 text-[var(--sage)]" />
      </button>
    </div>
  );
};
