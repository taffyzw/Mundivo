import React from 'react';
import { ShieldCheck, CheckCircle2, Award, BadgeCheck } from 'lucide-react';

interface VerificationBadgeProps {
  type: 'verified_farmer' | 'verified_investor' | 'verified_farm' | 'verified_product' | 'general';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  type,
  size = 'md',
  showLabel = true,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1 font-bold',
    md: 'text-xs px-3 py-1 gap-1.5 font-bold',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-black',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  switch (type) {
    case 'verified_farmer':
      return (
        <span
          id="badge-verified-farmer"
          className={`inline-flex items-center rounded-full bg-[#1B3C2B]/10 text-[#1B3C2B] border border-[#1B3C2B]/20 shadow-2xs ${sizeClasses[size]} ${className}`}
          title="Verified Farmer: Identity and agricultural credentials inspected by Mundivo Compliance"
        >
          <CheckCircle2 size={iconSizes[size]} className="text-[#1B3C2B] shrink-0" />
          {showLabel && <span>Verified Farmer</span>}
        </span>
      );
    case 'verified_investor':
      return (
        <span
          id="badge-verified-investor"
          className={`inline-flex items-center rounded-full bg-[#C49A6C]/15 text-[#8A5A2B] border border-[#C49A6C]/30 shadow-2xs ${sizeClasses[size]} ${className}`}
          title="Verified Investor: KYC and investor accreditation cleared"
        >
          <ShieldCheck size={iconSizes[size]} className="text-[#8A5A2B] shrink-0" />
          {showLabel && <span>Verified Investor</span>}
        </span>
      );
    case 'verified_farm':
      return (
        <span
          id="badge-verified-farm"
          className={`inline-flex items-center rounded-full bg-[#6F8B5E]/15 text-[#1B3C2B] border border-[#6F8B5E]/30 shadow-2xs ${sizeClasses[size]} ${className}`}
          title="Verified Farm: Land tenure (99-yr lease/title deed) and Agritex soil test verified"
        >
          <Award size={iconSizes[size]} className="text-[#1B3C2B] shrink-0" />
          {showLabel && <span>Verified Farm</span>}
        </span>
      );
    case 'verified_product':
      return (
        <span
          id="badge-verified-product"
          className={`inline-flex items-center rounded-full bg-[#B65C45]/10 text-[#9E4D39] border border-[#B65C45]/20 shadow-2xs ${sizeClasses[size]} ${className}`}
          title="Verified Product: Sourced directly from a vetted producer"
        >
          <BadgeCheck size={iconSizes[size]} className="text-[#9E4D39] shrink-0" />
          {showLabel && <span>Verified Product</span>}
        </span>
      );
    default:
      return (
        <span
          id="badge-verified-general"
          className={`inline-flex items-center rounded-full bg-[#1B3C2B]/10 text-[#1B3C2B] border border-[#1B3C2B]/20 ${sizeClasses[size]} ${className}`}
        >
          <CheckCircle2 size={iconSizes[size]} className="text-[#1B3C2B] shrink-0" />
          {showLabel && <span>Verified</span>}
        </span>
      );
  }
};
