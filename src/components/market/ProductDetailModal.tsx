import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  DollarSign,
  Package,
  Truck,
  MessageSquare,
  ShieldCheck,
  Flag,
  Share2,
  CheckCircle2,
  PhoneCall,
  Send,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { copyTextToClipboard } from '../../lib/clipboard';
import { VerificationBadge } from '../common/VerificationBadge';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  const { createInquiry, currentUser, openReportModal, isAuthenticated, setIsAuthModalOpen, showToast } = useApp();

  const [inquiryQuantity, setInquiryQuantity] = useState<number>(() =>
    product ? product.minimumOrderQuantity ?? product.minimumOrder ?? 1 : 5
  );
  const [offeredPrice, setOfferedPrice] = useState<number>(() =>
    product ? (product.pricePerUnit ?? product.price ?? 0) : 0
  );
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [deliveryPreference, setDeliveryPreference] = useState('Farm Pickup');
  const [showInquiryForm, setShowInquiryForm] = useState(false);

  if (!isOpen || !product) return null;

  const totalCost = inquiryQuantity * offeredPrice;

  // deliveryOptions is an optional field; legacy/demo products may omit it.
  const productDeliveryOptions =
    product.deliveryOptions && product.deliveryOptions.length > 0
      ? product.deliveryOptions
      : ['Farm Pickup', 'Local Delivery'];

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    createInquiry({
      productId: product.id,
      productName: product.name,
      farmerId: product.farmerId,
      buyerId: currentUser.id,
      buyerName: currentUser.name,
      quantityRequested: inquiryQuantity,
      unit: product.unit,
      offeredPricePerUnit: offeredPrice,
      message: inquiryMessage || `Inquiry for ${inquiryQuantity} ${product.unit} of ${product.name} with delivery via ${deliveryPreference}.`,
      deliveryPreference,
    });
    setShowInquiryForm(false);
    onClose();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `Check out ${product.name} from ${product.farmerName} on Mundivo Marketplace`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      void copyTextToClipboard(window.location.href).then((copied) => {
        showToast(
          copied ? 'Product link copied to clipboard!' : 'Copy the product link from your browser address bar.',
          copied ? 'success' : 'info',
        );
      });
    }
  };

  return (
    <div
      id="product-detail-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="product-detail-card"
        className="relative w-full max-w-2xl bg-white rounded-[32px] shadow-2xl border border-gray-200 overflow-hidden my-4 max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top Controls */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            onClick={handleShare}
            className="p-2 rounded-full bg-white/80 backdrop-blur-md text-stone-700 hover:bg-white transition-colors shadow-md"
            title="Share produce"
          >
            <Share2 size={18} />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-md"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Container */}
        <div className="overflow-y-auto flex-1">
          {/* Main Image */}
          <div className="relative h-64 sm:h-72 w-full bg-stone-900">
            <img
              src={product.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

            <div className="absolute bottom-4 left-4 right-4 text-white">
              <div className="flex items-center gap-2 mb-1">
                {product.isVerified || product.farmerVerified ? (
                  <VerificationBadge type="verified_product" size="sm" />
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-[10px] font-black text-amber-800">
                    Unverified listing
                  </span>
                )}
                {product.organic && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#81B29A] text-[#1B4332] text-[11px] font-black border border-[#E9EDC9]">
                    Organic Certified
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black">{product.name}</h2>
              <p className="text-xs sm:text-sm text-stone-200 font-medium flex items-center gap-1 mt-0.5">
                <MapPin size={14} className="text-[#81B29A] shrink-0" />
                <span>{product.location}</span>
              </p>
            </div>
          </div>

          {/* Pricing & Availability Bar */}
          <div className="p-4 sm:p-6 bg-[#F8F9F4] border-b border-gray-200 grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                Price per Unit
              </span>
              <span className="text-lg font-black text-[#1B4332]">
                ${product.pricePerUnit ?? product.price ?? 0} <span className="text-xs font-bold text-stone-500">/{product.unit}</span>
              </span>
            </div>

            <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                Available Stock
              </span>
              <span className="text-lg font-black text-stone-900">
                {product.quantityAvailable} {product.unit}s
              </span>
            </div>

            <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 block">
                Min. Order
              </span>
              <span className="text-lg font-black text-[#D4A373]">
                {product.minimumOrderQuantity ?? product.minimumOrder ?? 1} {product.unit}s
              </span>
            </div>
          </div>

          {/* Details Content */}
          <div className="p-5 sm:p-6 space-y-5 text-xs sm:text-sm">
            {/* Farmer Card */}
            <div className="flex items-center gap-3.5 p-4 rounded-[24px] bg-[#E9EDC9]/40 border border-[#81B29A]/30">
              <img
                src={product.farmerAvatar}
                alt={product.farmerName}
                className="w-12 h-12 rounded-2xl object-cover border-2 border-[#1B4332] shadow-2xs"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-black text-[#1B4332]">{product.farmerName}</h4>
                  {product.farmerVerified && (
                    <VerificationBadge type="verified_farmer" size="sm" showLabel={false} />
                  )}
                </div>
                <p className="text-xs text-stone-600 font-medium">
                  Producer • {product.farmerVerified ? 'Verified farm origin' : 'Farm verification pending'}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <h4 className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Product Specification & Quality
              </h4>
              <p className="text-[#2D312E] leading-relaxed bg-[#F8F9F4] p-4 rounded-2xl border border-gray-200 font-medium">
                {product.description}
              </p>
            </div>

            {/* Delivery & Logistics */}
            <div className="space-y-2">
              <h4 className="font-black text-stone-700 uppercase tracking-wider text-[11px]">
                Fulfillment & Delivery Channels
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {productDeliveryOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8F9F4] border border-gray-200 text-stone-800">
                    <Truck size={16} className="text-[#1B4332] shrink-0" />
                    <span className="text-xs font-bold">{opt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Harvest Date Info */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8F9F4] border border-gray-200 text-xs font-medium">
              <span className="text-stone-600 flex items-center gap-1.5">
                <Calendar size={14} className="text-[#1B4332]" />
                <span>Harvest / Packaging Date:</span>
              </span>
              <span className="font-black text-[#1B4332]">{product.harvestDate}</span>
            </div>

            {/* Inquiry Form Accordion */}
            {showInquiryForm && (
              <form onSubmit={handleSendInquiry} className="p-5 rounded-[24px] bg-[#E9EDC9]/50 border border-[#81B29A]/40 space-y-3.5">
                <h4 className="font-black text-[#1B4332] text-sm">
                  Send Purchase Inquiry / Price Offer
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider">
                      Quantity ({product.unit})
                    </label>
                    <input
                      type="number"
                      min={product.minimumOrderQuantity ?? product.minimumOrder ?? 1}
                      max={product.quantityAvailable}
                      value={inquiryQuantity}
                      onChange={(e) => setInquiryQuantity(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-black text-[#1B4332] focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider">
                      Offered Price (${product.unit})
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={offeredPrice}
                      onChange={(e) => setOfferedPrice(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-black text-[#1B4332] focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider">
                    Delivery Method
                  </label>
                  <select
                    value={deliveryPreference}
                    onChange={(e) => setDeliveryPreference(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-bold text-stone-800 focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
                  >
                    {productDeliveryOptions.map((opt, i) => (
                      <option key={i} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-stone-700 uppercase tracking-wider">
                    Message / Delivery Address (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Provide details such as warehouse location or delivery timeframe..."
                    className="w-full p-2.5 rounded-xl border border-gray-200 bg-white resize-none text-xs font-medium text-stone-800 focus:ring-2 focus:ring-[#1B4332] focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[11px] text-stone-500 font-bold block">Total Est. Value</span>
                    <span className="text-lg font-black text-[#1B4332]">${totalCost.toLocaleString()} USD</span>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#153427] text-white font-black text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Send size={14} />
                    <span>Send Offer to Farmer</span>
                  </button>
                </div>
              </form>
            )}

            {/* Report Link */}
            <div className="flex justify-center pt-1">
              <button
                onClick={() =>
                  openReportModal({
                    type: 'product',
                    id: product.id,
                    name: product.name,
                  })
                }
                className="text-xs text-stone-400 hover:text-rose-600 font-semibold flex items-center gap-1 transition-colors"
              >
                <Flag size={12} />
                <span>Report damaged, fake or mispriced produce</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-gray-200 bg-white flex items-center justify-between gap-3 shadow-md z-20">
          <div>
            <span className="text-[11px] text-stone-400 font-bold uppercase tracking-wider block">Asking Price</span>
            <span className="text-lg font-black text-[#1B4332]">${product.pricePerUnit ?? product.price ?? 0} /{product.unit}</span>
          </div>

          <button
            onClick={() => {
              if (!isAuthenticated) {
                setIsAuthModalOpen(true);
                return;
              }
              setShowInquiryForm(!showInquiryForm);
            }}
            className="px-6 py-3 rounded-xl bg-[#1B4332] hover:bg-[#153427] text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all transform active:scale-98"
          >
            <MessageSquare size={16} />
            <span>{showInquiryForm ? 'Hide Form' : 'Inquire / Place Order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
