import React, { useEffect, useState } from 'react';
import { X, ImagePlus, Package } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductCategory } from '../../types';

export const ProductUploadModal: React.FC = () => {
  const { isProductUploadOpen, setIsProductUploadOpen, addProduct, currentUser } = useApp();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Grains & Cereals');
  const [description, setDescription] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState<number | ''>('');
  const [currency, setCurrency] = useState('USD');
  const [unit, setUnit] = useState('tonne');
  const [quantityAvailable, setQuantityAvailable] = useState<number | ''>('');
  const [minimumOrderQuantity] = useState(1);
  const [location, setLocation] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [organic, setOrganic] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isProductUploadOpen && currentUser.role !== 'farmer') {
      setIsProductUploadOpen(false);
    }
  }, [currentUser.role, isProductUploadOpen, setIsProductUploadOpen]);

  if (!isProductUploadOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Enter a product or crop name.';
    if (!description.trim()) nextErrors.description = 'Add a description of the product.';
    if (!location.trim()) nextErrors.location = 'Enter where the product is located.';
    if (!harvestDate) nextErrors.harvestDate = 'Select an expected availability date.';
    if (harvestDate && harvestDate < new Date().toISOString().split('T')[0]) {
      nextErrors.harvestDate = 'Availability date cannot be in the past.';
    }
    if (!imageUrl) nextErrors.image = 'Add a product image.';
    if (pricePerUnit === '' || pricePerUnit <= 0) nextErrors.price = 'Enter a price greater than zero.';
    if (quantityAvailable === '' || quantityAvailable <= 0) nextErrors.quantity = 'Enter a quantity greater than zero.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const result = await addProduct({
        farmerId: currentUser.id,
        farmerName: currentUser.name,
        farmerAvatar: currentUser.avatar,
        farmerVerified: true,
        name,
        category,
        description,
        pricePerUnit: Number(pricePerUnit),
        currency,
        unit,
        quantityAvailable: Number(quantityAvailable),
        minimumOrderQuantity,
        location,
        harvestDate,
        organic,
        images: [imageUrl],
        deliveryOptions: ['Farm Pickup', 'Transporter Arranged (Harare / Bulawayo)'],
        status: 'available',
      });

      if (!result.success) {
        setErrors((prev) => ({ ...prev, submit: result.error || 'We could not save this listing.' }));
        return;
      }

      setIsProductUploadOpen(false);
      setErrors({});
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Choose a JPG, PNG, WEBP, or other image file.' }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Choose an image smaller than 2 MB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => setErrors((prev) => ({ ...prev, image: 'The image could not be read. Try another file.' }));
    reader.readAsDataURL(file);
  };

  const fieldError = (field: string) => errors[field] && <p className="text-[11px] font-bold text-rose-600">{errors[field]}</p>;

  return (
    <div
      id="product-upload-modal-overlay"
      className="ui-modal-overlay"
    >
      <div
        id="product-upload-card"
        className="w-full max-w-xl bg-white rounded-[32px] shadow-2xl border border-gray-200 overflow-hidden my-4 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1B3C2B] text-white">
          <div className="flex items-center gap-2.5">
            <Package size={22} className="text-[#E5E0CE]" />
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
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setErrors((prev) => ({ ...prev, name: '' }))}
                placeholder="e.g. Grade A White Non-GMO Maize"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
              />
              {fieldError('name')}
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Product Category
              </label>
              <select
                id="produce-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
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
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-[#1B3C2B] focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden font-black"
              />
              {fieldError('price')}
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Unit
              </label>
              <select
                id="produce-unit-select"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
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
                value={quantityAvailable}
                onChange={(e) => setQuantityAvailable(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
              />
              {fieldError('quantity')}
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
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="District, Province"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
              />
              {fieldError('location')}
            </div>

            <div className="space-y-1">
              <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Harvest / Ready Date
              </label>
              <input
                id="produce-harvest-date-input"
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-bold focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
              />
              {fieldError('harvestDate')}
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. SC719 variety, moisture content tested at 12.5%, cleaned and bagged in standard 50kg polypropylene bags."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-medium focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden resize-none"
            />
            {fieldError('description')}
          </div>

          {/* Image upload */}
          <div className="space-y-1">
            <label className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
              <span className="inline-flex items-center gap-1"><ImagePlus size={13} /> Product Image</span>
            </label>
            <input
              id="produce-image-file-input"
              type="file"
              accept="image/*"
              onChange={(e) => handleImageChange(e.target.files?.[0])}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-700 font-medium file:mr-3 file:rounded-lg file:border-0 file:bg-[#1B3C2B] file:px-3 file:py-1.5 file:text-white"
            />
            <input
              id="produce-image-url-input"
              type="url"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Or paste an image URL"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-stone-900 font-medium focus:bg-white focus:ring-2 focus:ring-[#1B3C2B] focus:outline-hidden"
            />
            {imageUrl && <img src={imageUrl} alt="Product preview" className="h-24 w-full rounded-xl object-cover" />}
            {fieldError('image')}
          </div>

          {/* Organic checkbox */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              id="produce-organic-checkbox"
              type="checkbox"
              checked={organic}
              onChange={(e) => setOrganic(e.target.checked)}
              className="w-4 h-4 text-[#1B3C2B] rounded border-gray-300 focus:ring-[#1B3C2B]"
            />
            <span className="font-bold text-[#26332A]">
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
              disabled={isSubmitting}
              className="px-6 py-2.5 text-xs sm:text-sm font-black text-white bg-[#1B3C2B] hover:bg-[#142E21] rounded-xl shadow-md transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Publishing…' : 'Publish to Marketplace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
