import React, { useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  MapPin,
  Package,
  Calendar,
  Sparkles,
  ShoppingBag,
  Leaf,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductCategory } from '../../types';
import { VerificationBadge } from '../common/VerificationBadge';
import { ProductDetailModal } from './ProductDetailModal';

export const Marketplace: React.FC = () => {
  const {
    products,
    productsLoadState,
    productsLoadError,
    refreshProducts,
    setIsProductUploadOpen,
    selectedProduct,
    setSelectedProduct,
    currentUser,
    isAuthenticated,
    setIsAuthModalOpen,
    showToast,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('All');
  const [organicOnly, setOrganicOnly] = useState(false);

  const categoryNames: string[] = Array.from(
    new Set<string>(products.map((product) => String(product.category || '')).filter(Boolean)),
  );
  const categories = ['All', ...categoryNames.sort((a, b) => a.localeCompare(b))] as (ProductCategory | 'All')[];

  // Filter products
  const filteredProducts = products.filter((prod) => {
    if (selectedCategory !== 'All' && prod.category !== selectedCategory) {
      return false;
    }
    if (
      searchQuery &&
      !prod.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !prod.location.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    if (selectedProvince !== 'All' && !prod.location.includes(selectedProvince)) {
      return false;
    }
    if (organicOnly && !prod.organic) {
      return false;
    }
    return true;
  });

  return (
    <div id="marketplace-page" className="max-w-7xl mx-auto w-full p-3 sm:p-6 space-y-6">
      {/* Header with Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1B3C2B] tracking-tight">
              Farm Marketplace
            </h1>
            <span className="px-3 py-0.5 rounded-full bg-[#E5E0CE] text-[#1B3C2B] border border-[#6F8B5E]/40 text-xs font-black uppercase">
              Direct from Farm
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 font-medium mt-1">
            Source Zimbabwean agricultural commodities, grains, horticulture and livestock directly from farm gates.
          </p>
          <p className="text-[11px] text-amber-700 font-medium mt-1">
            Listings and inquiries are cached on this device; server synchronisation is best-effort.
          </p>
          {productsLoadState === 'loading' && (
            <p className="text-[11px] text-stone-500 font-medium mt-1">Loading shared marketplace listings…</p>
          )}
          {productsLoadState === 'error' && (
            <p className="text-[11px] text-rose-700 font-medium mt-1">
              Shared listings could not be refreshed. Showing cached listings. {productsLoadError}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshProducts()}
            disabled={productsLoadState === 'loading'}
            className="px-4 py-3 rounded-2xl border border-gray-200 bg-white hover:bg-[#EFEADF] text-[#1B3C2B] font-black text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            {productsLoadState === 'loading' ? 'Refreshing…' : 'Refresh Listings'}
          </button>
          <button
            id="list-produce-btn"
            onClick={() => {
              if (!isAuthenticated) {
                setIsAuthModalOpen(true);
                return;
              }
              if (currentUser.role !== 'farmer') {
                showToast('Only farmer accounts can list marketplace products.', 'warning');
                return;
              }
              setIsProductUploadOpen(true);
            }}
            className="px-5 py-3 rounded-2xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-black text-xs sm:text-sm shadow-md shadow-[#1B3C2B]/25 flex items-center gap-2 transition-transform active:scale-95"
          >
            <Plus size={16} />
            <span>List New Product</span>
          </button>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search size={18} className="absolute left-3.5 top-3.5 text-stone-400" />
            <input
              id="marketplace-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search produce by name, crop or district (e.g. Maize, Mazowe, Tomatoes)..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F7F2E7] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B] text-[#26332A] font-medium"
            />
          </div>

          {/* Province Filter */}
          <div className="w-full md:w-56 shrink-0">
            <select
              id="marketplace-province-select"
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="w-full p-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F7F2E7] text-[#26332A] font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B]"
            >
              <option value="All">All Regions</option>
              <option value="Mashonaland Central">Mashonaland Central</option>
              <option value="Mashonaland East">Mashonaland East</option>
              <option value="Manicaland">Manicaland</option>
              <option value="Midlands">Midlands</option>
              <option value="Matabeleland South">Matabeleland South</option>
            </select>
          </div>

          {/* Organic Toggle */}
          <button
            onClick={() => setOrganicOnly(!organicOnly)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors shrink-0 ${
              organicOnly
                ? 'bg-[#1B3C2B] text-white border-[#1B3C2B]'
                : 'bg-[#F7F2E7] text-[#26332A] border-gray-200 hover:bg-[#EFEADF]'
            }`}
          >
            <Leaf size={14} className={organicOnly ? 'text-white' : 'text-[#6F8B5E]'} />
            <span>Organic Only</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 text-xs px-3.5 py-1.5 rounded-full font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-[#1B3C2B] text-white shadow-xs'
                  : 'bg-[#EFEADF] hover:bg-[#E5E0CE] text-[#26332A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            id={`product-card-${product.id}`}
            onClick={() => setSelectedProduct(product)}
            className="group bg-white rounded-[28px] border border-gray-200 shadow-md hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
          >
            {/* Image Container */}
            <div className="relative h-44 w-full bg-stone-900 overflow-hidden">
              <img
                src={product.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

              {/* Badges on image */}
              <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
                {product.demoData ? (
                  <span className="px-2.5 py-0.5 rounded-full border border-sky-200 bg-sky-50 text-[10px] font-black text-sky-800">
                    DEMO SAMPLE
                  </span>
                ) : product.isVerified || product.farmerVerified ? (
                  <VerificationBadge type="verified_product" size="sm" />
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-[10px] font-black text-amber-800">
                    Unverified listing
                  </span>
                )}
                {product.organic && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1B3C2B] text-[#E5E0CE] border border-[#6F8B5E]/40 text-[10px] font-black">
                    Organic
                  </span>
                )}
              </div>

              <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5E0CE]">
                  {product.category}
                </span>
                <h3 className="text-base font-black truncate leading-tight">{product.name}</h3>
              </div>
            </div>

            {/* Product Body */}
            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 bg-white">
              <div className="space-y-1.5">
                <p className="text-xs text-stone-600 font-medium line-clamp-2 leading-relaxed">
                  {product.description}
                </p>

                <div className="flex items-center gap-1 text-xs text-stone-500 font-medium">
                  <MapPin size={13} className="text-[#6F8B5E] shrink-0" />
                  <span className="truncate">{product.location}</span>
                </div>
              </div>

              {/* Price & Quantity Footer */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-stone-400 font-bold block uppercase tracking-wider">Asking Price</span>
                  <span className="text-base font-black text-[#1B3C2B]">
                    ${product.pricePerUnit ?? product.price ?? 0} <span className="text-xs font-medium text-stone-400">/{product.unit}</span>
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-stone-400 font-bold block uppercase tracking-wider">Available</span>
                  <span className="text-xs font-black text-[#26332A]">
                    {product.quantityAvailable} {product.unit}s
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredProducts.length === 0 && (
        <div className="text-center py-16 px-4 bg-white rounded-[32px] border border-gray-200 max-w-md mx-auto space-y-3 shadow-md">
          <ShoppingBag size={40} className="mx-auto text-stone-400" />
          <h3 className="text-lg font-black text-[#1B3C2B]">No Farm Produce Found</h3>
          <p className="text-xs text-stone-500 font-medium">
            No active listings match your selected search criteria or filter combinations.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              setSelectedProvince('All');
              setOrganicOnly(false);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#1B3C2B] text-white font-bold text-xs"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Modals */}
      <ProductDetailModal
        product={selectedProduct}
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
      />

    </div>
  );
};
