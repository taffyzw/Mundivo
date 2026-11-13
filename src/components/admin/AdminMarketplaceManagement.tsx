import React, { useState } from 'react';
import {
  ShoppingBag,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Tag,
  MapPin,
  Leaf,
  Layers,
  DollarSign,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductModerationStatus } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminMarketplaceManagement: React.FC = () => {
  const { products, moderateProduct } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    type: ProductModerationStatus;
    product: Product;
  } | null>(null);

  const categoryOptions = Array.from(
    new Set<string>(products.map((product) => String(product.category || '')).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const filteredProducts = products.filter(prod => {
    const matchesSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.farmerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || prod.category === categoryFilter;
    const modStatus = prod.moderationStatus || 'active';
    const matchesStatus = statusFilter === 'all' || modStatus === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleConfirmAction = (reason?: string) => {
    if (!confirmModal) return;
    const { type, product } = confirmModal;

    moderateProduct(product.id, type, reason);
    setConfirmModal(null);
    if (selectedProduct?.id === product.id) {
      setSelectedProduct(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            Marketplace Produce Moderation
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review bulk harvest listings, organic certifications, pricing benchmarks, and minimum order thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
            🌾 {products.length} Active Batches
          </span>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200">
            🛒 Marketplace Moderation
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search produce, farmer, grade..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Produce Categories</option>
            {categoryOptions.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Moderation Tiers</option>
            <option value="active">Active / Listed</option>
            <option value="pending_approval">Pending Inspection</option>
            <option value="flagged">Flagged Pricing / Grade</option>
            <option value="removed">Delisted / Removed</option>
          </select>
        </div>
      </div>

      {/* Produce Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProducts.map(product => {
          const modStatus = product.moderationStatus || 'active';

          return (
            <div
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={product.images?.[0] || "/images/zimbabwe/farm-landscape.svg"}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 right-3 flex gap-1">
                    {product.organic && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1 shadow-sm">
                        <Leaf className="w-3 h-3" />
                        Organic
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold shadow-sm ${
                        modStatus === 'active'
                          ? 'bg-emerald-600 text-white'
                          : modStatus === 'flagged'
                          ? 'bg-amber-500 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {modStatus.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      {product.category}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base leading-tight mt-0.5">{product.name}</h3>
                    <p className="text-xs text-emerald-700 font-semibold mt-0.5">Producer: {product.farmerName}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-400 font-semibold block">Price per Unit</span>
                      <span className="font-bold text-emerald-700 text-sm">${product.pricePerUnit ?? product.price ?? 0}/{product.unit}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Available Stock</span>
                      <span className="font-bold text-slate-800 text-sm">{product.quantityAvailable} {product.unit}s</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {product.location}
                    </span>
                    <span>Min Order: {product.minimumOrder ?? product.minimumOrderQuantity ?? 1} {product.unit}s</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedProduct(product)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-colors flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Inspect
                </button>

                <div className="flex items-center gap-1.5">
                  {modStatus !== 'active' ? (
                    <button
                      onClick={() => setConfirmModal({ type: 'active', product })}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                    >
                      Approve Listing
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmModal({ type: 'removed', product })}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs rounded-xl transition-colors"
                    >
                      Delist Produce
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation Dialog */}
      {confirmModal && (
        <AdminConfirmDialog
          isOpen={true}
          onClose={() => setConfirmModal(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmModal.type === 'active'
              ? `Approve Marketplace Listing: ${confirmModal.product.name}`
              : `Delist Produce: ${confirmModal.product.name}`
          }
          message={
            confirmModal.type === 'active'
              ? 'This batch will be available for wholesale and retail buyers to purchase and initiate inquiries.'
              : 'Delisting will hide this produce batch from buyer search results.'
          }
          variant={confirmModal.type === 'active' ? 'success' : 'danger'}
          requireReason={confirmModal.type !== 'active'}
          confirmLabel={confirmModal.type === 'active' ? 'Approve Batch' : 'Delist Batch'}
        />
      )}
    </div>
  );
};
