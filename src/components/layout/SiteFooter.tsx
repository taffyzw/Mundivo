import React from 'react';
import { Download, Smartphone } from 'lucide-react';

export const SiteFooter: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer id="site-footer" className="border-t border-stone-200 bg-white/85">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <img src="/mundivo-symbol.png" alt="" className="h-11 w-11 object-contain" />
          <div>
            <p className="text-sm font-black tracking-tight text-[#1B4332]">MUNDIVO</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
              Connecting Agriculture. Growing Opportunity.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <a
            href="/downloads/mundivo-android.apk"
            download="Mundivo-Android.apk"
            type="application/vnd.android.package-archive"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-black text-white shadow-sm transition-colors hover:bg-[#143526] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#81B29A] focus-visible:ring-offset-2"
          >
            <Smartphone size={15} className="text-[#E9EDC9]" aria-hidden="true" />
            Download MUNDIVO for Android
            <Download size={14} className="text-[#81B29A]" aria-hidden="true" />
          </a>
          <p className="text-[10px] font-medium text-stone-500">Android app installation required.</p>
        </div>
      </div>

      <div className="border-t border-stone-200/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-[11px] text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} MUNDIVO. All rights reserved.</p>
          <p>Connecting Agriculture. Growing Opportunity.</p>
        </div>
      </div>
    </footer>
  );
};
