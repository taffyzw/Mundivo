import React, { useState } from 'react';
import { X, Plus, Upload, Tag, MapPin, DollarSign, Calendar, Package } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductCategory } from '../../types';

export const ProductUploadModal: React.FC = () => {
  const { isProductUploadOpen, setIsProductUploadOpen, addProduct, currentUser } = useApp();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Grains & Cereals');
  const [description, setDescription] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState<number>(320);
  const [currency, setCurrency] = useState('USD');
  const [unit, setUnit] = useState('tonne');
  const [quantityAvailable, setQuantityAvailable] = useState<number>(50);
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState<number>(2);
  const [location, setLocation] = useState('Mazowe, Mashonaland Central');
  const [harvestDate, setHarvestDate] = useState('2024-11-15');
  const [organic, setOrganic] = useState(false);
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=800&auto=format&fit=crop&q=80');

  if (!isProductUploadOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProduct({
      farmerId: currentUser.id,
      farmerName: currentUser.name,
      farmerAvatar: currentUser.avatar,
      farmerVerified: true,
      name,
      category,
      description,
      pricePerUnit,
      currency,
      unit,
      quantityAvailable,
      minimumOrderQuantity,
      location,
      harvestDate,
      organic,
      images: [imageUrl],
      deliveryOptions: ['Farm Pickup', 'Transporter Arranged (Harare / Bulawayo)'],
      status: 'available',
    });

    setIsProductUploadOpen(false);
  };

  return (
    <div
      id="product-upload-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="product-upload-card"
        className="w-full max-w-xl bg-white rounded-[32px] shadow-2xl border border-gray-200 overflow-hidden my-4 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1B4332] text-white">
          <div className="flex items-center gap-2.5">
            <Package size={22} className="text-[#E9EDC9]" />
            <h3 className="text-lg font-black">List Agricultural Produce</h3>
          </div>
          <button
            id="close-product-upload-btn"
            onClick={() => setIsProductUploadOpen(false)}
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4 max-h-[80vh] overflow-y-auto text-xs sm:text-sm">
          {/* Produce Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Produce Name
              </label>
              <input
                id="produce-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Grade A White Non-GMO Maize"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              />
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Product Category
              </label>
              <select
                id="produce-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              >
                <option value="Grains & Cereals">Grains & Cereals (Maize, Wheat, Sorghum)</option>
                <option value="Horticulture & Vegetables">Horticulture & Vegetables (Tomatoes, Cabbage)</option>
                <option value="Legumes & Oilseeds">Legumes & Oilseeds (Soybeans, Groundnuts)</option>
                <option value="Fruits & Citrus">Fruits & Citrus (Oranges, Blueberries, Mangoes)</option>
                <option value="Livestock & Poultry">Livestock & Poultry (Broilers, Goats, Beef)</option>
                <option value="Tubers & Roots">Tubers & Roots (Potatoes, Cassava)</option>
              </select>
            </div>
          </div>

          {/* Pricing & Units */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Price (USD)
              </label>
              <input
                id="produce-price-input"
                type="number"
                min={1}
                required
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-[#1B4332] focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden font-black"
              />
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Unit
              </label>
              <select
                id="produce-unit-select"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              >
                <option value="tonne">Tonne (MT)</option>
                <option value="50kg bag">50kg Bag</option>
                <option value="crate">Crate (10kg)</option>
                <option value="bird">Live Bird</option>
                <option value="head">Head (Cattle/Goat)</option>
                <option value="kg">Kilogram (kg)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Available Qty
              </label>
              <input
                id="produce-quantity-input"
                type="number"
                min={1}
                required
                value={quantityAvailable}
                onChange={(e) => setQuantityAvailable(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              />
            </div>
          </div>

          {/* Location & Harvest Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Farm Location
              </label>
              <input
                id="produce-location-input"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="District, Province"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              />
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Harvest / Ready Date
              </label>
              <input
                id="produce-harvest-date-input"
                type="date"
                required
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
              Detailed Description & Specifications
            </label>
            <textarea
              id="produce-desc-textarea"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. SC719 variety, moisture content tested at 12.5%, cleaned and bagged in standard 50kg polypropylene bags."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-medium focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden resize-none"
            />
          </div>

          {/* Image URL / Sample Selection */}
          <div className="space-y-1">
            <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
              Produce Photo URL
            </label>
            <input
              id="produce-image-url-input"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-stone-900 font-medium focus:bg-white focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
            />
          </div>

          {/* Organic checkbox */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              id="produce-organic-checkbox"
              type="checkbox"
              checked={organic}
              onChange={(e) => setOrganic(e.target.checked)}
              className="w-4 h-4 text-[#1B4332] rounded border-gray-300 focus:ring-[#1B4332]"
            />
            <span className="font-bold text-[#2D312E]">
              Certified Organic / Eco-friendly Chemical-Free Produce
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200">
            <button
              type="button"
              id="cancel-upload-produce-btn"
              onClick={() => setIsProductUploadOpen(false)}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-600 hover:text-stone-900 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submit-upload-produce-btn"
              className="px-6 py-2.5 text-xs sm:text-sm font-black text-white bg-[#1B4332] hover:bg-[#153427] rounded-xl shadow-md transition-colors"
            >
              Publish to Marketplace
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
