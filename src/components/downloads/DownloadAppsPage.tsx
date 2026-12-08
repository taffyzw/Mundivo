import React, { useEffect, useState } from 'react';
import {
  Apple,
  CheckCircle2,
  Clock3,
  Download,
  Laptop,
  LoaderCircle,
  Monitor,
  PackageCheck,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface DownloadArtifact {
  label: string;
  format: string;
  fileName: string;
  url: string;
  mime?: string;
  sizeBytes?: number;
  sha256?: string;
}

interface PlatformDownload {
  status: 'available' | 'coming_soon';
  artifacts: DownloadArtifact[];
  note?: string;
  version?: string;
  versionCode?: number;
  builtAt?: string | null;
  signed?: boolean;
  appStoreUrl?: string;
}

interface DownloadManifest {
  schemaVersion: number;
  app: string;
  appVersion: string;
  generatedAt: string;
  platforms: Record<string, PlatformDownload>;
}

const PLATFORM_ORDER = ['android', 'windows', 'linux', 'macos', 'ios'] as const;

const PLATFORM_META: Record<
  (typeof PLATFORM_ORDER)[number],
  { name: string; description: string; icon: typeof Smartphone }
> = {
  android: {
    name: 'Android',
    description: 'Phones and tablets running Android 7.0 or newer.',
    icon: Smartphone,
  },
  windows: {
    name: 'Windows',
    description: 'Windows 10 and Windows 11 desktop and laptop computers.',
    icon: Monitor,
  },
  linux: {
    name: 'Linux',
    description: 'x86_64 desktops using AppImage or Debian-based packages.',
    icon: Laptop,
  },
  macos: {
    name: 'macOS',
    description: 'Apple Silicon and Intel Macs.',
    icon: Apple,
  },
  ios: {
    name: 'iPhone & iPad',
    description: 'Install through the App Store once Apple review is complete.',
    icon: Smartphone,
  },
};

function formatBytes(bytes?: number): string | null {
  if (!bytes || bytes <= 0) return null;
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes >= 100 ? megabytes.toFixed(0) : megabytes.toFixed(1)} MB`;
}

function formatBuildDate(value?: string | null): string | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toLocaleString();
}

const PlatformCard: React.FC<{
  platform: (typeof PLATFORM_ORDER)[number];
  entry?: PlatformDownload;
  loading: boolean;
  failed: boolean;
}> = ({ platform, entry, loading, failed }) => {
  const meta = PLATFORM_META[platform];
  const Icon = meta.icon;
  const available = entry?.status === 'available' && (entry.artifacts.length > 0 || Boolean(entry.appStoreUrl));
  const versionLabel = entry?.version
    ? `${entry.version}${entry.versionCode ? ` (${entry.versionCode})` : ''}`
    : null;

  return (
    <article className="ui-card flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--surface-muted)] text-[var(--primary)]">
          <Icon size={22} aria-hidden="true" />
        </div>
        {loading ? (
          <span className="ui-badge inline-flex items-center gap-1">
            <LoaderCircle size={12} className="animate-spin" /> Checking
          </span>
        ) : available ? (
          <span className="ui-badge inline-flex items-center gap-1 bg-[var(--success-soft)] text-[var(--success)]">
            <CheckCircle2 size={12} /> Available
          </span>
        ) : (
          <span className="ui-badge inline-flex items-center gap-1">
            <Clock3 size={12} /> Coming soon
          </span>
        )}
      </div>

      <div className="mt-4 flex-1">
        <h2 className="font-display text-xl font-semibold text-[var(--heading)]">{meta.name}</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{meta.description}</p>

        {versionLabel && (
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">
            Version {versionLabel}
          </p>
        )}

        {platform === 'android' && formatBuildDate(entry?.builtAt) && (
          <p className="mt-1 text-[11px] font-semibold text-[var(--text-muted)]">
            Built {formatBuildDate(entry?.builtAt)}
          </p>
        )}

        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {failed
            ? 'Download availability could not be loaded. Refresh the page to try again.'
            : entry?.note || (loading ? 'Checking the published release manifest…' : 'No verified build is published yet.')}
        </p>

        {entry?.signed && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--success)]">
            <ShieldCheck size={13} /> Signed release verified
          </p>
        )}
      </div>

      <div className="mt-5 space-y-2">
        {available && entry.artifacts.map((artifact) => (
          <a
            key={artifact.url}
            href={artifact.url}
            download={artifact.fileName}
            type={artifact.mime}
            className="ui-btn ui-btn-primary w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Download size={15} aria-hidden="true" />
              {artifact.label}
            </span>
            {formatBytes(artifact.sizeBytes) && (
              <span className="text-[10px] font-bold opacity-80">{formatBytes(artifact.sizeBytes)}</span>
            )}
          </a>
        ))}

        {available && entry.appStoreUrl && (
          <a
            href={entry.appStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-btn ui-btn-primary w-full justify-between"
          >
            <span className="inline-flex items-center gap-2">
              <Apple size={15} aria-hidden="true" /> View on the App Store
            </span>
          </a>
        )}

        {!available && !loading && (
          <button type="button" disabled className="ui-btn ui-btn-secondary w-full cursor-not-allowed opacity-60">
            <Clock3 size={15} aria-hidden="true" /> Not available yet
          </button>
        )}

        {!available && loading && (
          <button type="button" disabled className="ui-btn ui-btn-secondary w-full cursor-wait opacity-60">
            <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Loading
          </button>
        )}
      </div>

      {entry?.artifacts.some((artifact) => artifact.sha256) && (
        <p className="mt-3 break-all text-[9px] leading-relaxed text-[var(--text-faint)]">
          SHA-256 {entry.artifacts.find((artifact) => artifact.sha256)?.sha256}
        </p>
      )}
    </article>
  );
};

export const DownloadAppsPage: React.FC = () => {
  const [manifest, setManifest] = useState<DownloadManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadManifest() {
      try {
        const response = await fetch('/downloads/apps-manifest.json', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as DownloadManifest;
        if (!data?.platforms) throw new Error('Invalid download manifest');
        setManifest(data);
        setFailed(false);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Unable to load the MUNDIVO download manifest:', error);
          setFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadManifest();
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-7">
      <section className="ui-card overflow-hidden">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-center">
          <div>
            <p className="ui-eyebrow">MUNDIVO applications</p>
            <h1 className="mt-2 max-w-2xl font-display text-3xl font-semibold leading-tight text-[var(--heading)] sm:text-4xl">
              Take the agricultural workspace with you.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              Download MUNDIVO for your device. The same verified accounts, opportunities and secure
              Supabase data are available on every supported platform.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
                <ShieldCheck size={13} className="text-[var(--success)]" /> Verified artifacts only
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
                <PackageCheck size={13} className="text-[var(--primary)]" /> Published checksums
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5">
            <div className="flex items-center gap-3">
              <img src="/mundivo-app-icon.png" alt="" className="h-14 w-14 rounded-2xl" />
              <div>
                <p className="font-display text-lg font-semibold text-[var(--heading)]">MUNDIVO</p>
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">Connecting Agriculture. Growing Opportunity.</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">Release</dt>
                <dd className="mt-1 font-bold text-[var(--text-strong)]">{manifest?.appVersion || 'Checking…'}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">Platforms</dt>
                <dd className="mt-1 font-bold text-[var(--text-strong)]">5 planned</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {failed && (
        <div className="rounded-2xl border border-[var(--warning)] bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--warning-strong)]">
          The release manifest could not be loaded. No download links are shown until availability can be verified.
        </div>
      )}

      <section aria-labelledby="download-platforms-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="download-platforms-heading" className="font-display text-xl font-semibold text-[var(--heading)]">
              Choose your platform
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Only installers that have been built and published appear as downloads.
            </p>
          </div>
          {manifest && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-faint)]">
              Published {new Date(manifest.generatedAt).toLocaleDateString()}
            </p>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PLATFORM_ORDER.map((platform) => (
            <PlatformCard
              key={platform}
              platform={platform}
              entry={manifest?.platforms[platform]}
              loading={loading}
              failed={failed}
            />
          ))}
        </div>
      </section>

      <section className="ui-card p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--heading)]">Installation notes</h2>
        <div className="mt-3 grid gap-4 text-xs leading-relaxed text-[var(--text-muted)] md:grid-cols-3">
          <p>
            <strong className="text-[var(--text-strong)]">Android:</strong> Android may ask you to allow installs
            from this browser. Existing installs signed with an older key must be uninstalled once before updating.
          </p>
          <p>
            <strong className="text-[var(--text-strong)]">Desktop:</strong> Windows may show a SmartScreen warning
            until code-signing is configured. Linux AppImage files can be made executable and run without installation.
          </p>
          <p>
            <strong className="text-[var(--text-strong)]">iPhone:</strong> MUNDIVO will only appear on the App Store
            after an Apple-signed build has passed App Review. We do not distribute test or unsigned iOS builds here.
          </p>
        </div>
      </section>
    </div>
  );
};
