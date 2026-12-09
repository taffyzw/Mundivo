import React from 'react';

export const SiteFooter: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer id="site-footer" className="border-t border-[var(--border-glass)] bg-[var(--surface-glass)] backdrop-blur-xl md:pl-[264px]">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4 px-4 py-7 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <img src="/mundivo-symbol.png" alt="" className="h-10 w-10 object-contain" />
          <div>
            <p className="font-display text-sm font-semibold tracking-tight text-[var(--text-strong)]">MUNDIVO</p>
            <p className="ui-eyebrow">Connecting Agriculture. Growing Opportunity.</p>
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Secure agricultural workspaces for farmers, investors and buyers.
        </p>
      </div>

      <div className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-4 py-4 text-[11px] text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} MUNDIVO. All rights reserved.</p>
          <p>Grown in Zimbabwe. Built for the world.</p>
        </div>
      </div>
    </footer>
  );
};
