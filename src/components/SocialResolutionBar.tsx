import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { AdFormat } from '../types/campaign';

export interface SocialResolutionPreset {
  id: string;
  format: AdFormat;
  label: string;
  platforms: string;
  resolution: string;
  accent: string;
  icon: 'tiktok' | 'youtube' | 'instagram-square' | 'instagram-portrait' | 'facebook';
}

export const SOCIAL_RESOLUTION_PRESETS: SocialResolutionPreset[] = [
  {
    id: 'tiktok-reels',
    format: '9:16',
    label: 'TikTok / Reels / Shorts',
    platforms: 'TikTok · IG Reels · YT Shorts · FB Reels',
    resolution: '1080×1920',
    accent: '#FE2C55',
    icon: 'tiktok',
  },
  {
    id: 'facebook-youtube',
    format: '16:9',
    label: 'YouTube / LinkedIn / FB Live',
    platforms: 'YouTube · LinkedIn · Twitch · Facebook',
    resolution: '1920×1080',
    accent: '#FF0000',
    icon: 'youtube',
  },
  {
    id: 'instagram-square',
    format: '1:1',
    label: 'Instagram Feed / Meta Ads',
    platforms: 'IG Feed · Facebook Ads Carré',
    resolution: '1080×1080',
    accent: '#E1306C',
    icon: 'instagram-square',
  },
  {
    id: 'instagram-portrait',
    format: '4:5',
    label: 'Instagram / FB Portrait',
    platforms: 'IG Portrait · Facebook Feed Pro',
    resolution: '1080×1350',
    accent: '#1877F2',
    icon: 'facebook',
  },
];

function PlatformIcon({ kind }: { kind: SocialResolutionPreset['icon'] }) {
  if (kind === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.24 8.24 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.24Z" />
      </svg>
    );
  }
  if (kind === 'youtube') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81ZM9.6 15.56V8.44L15.82 12 9.6 15.56Z" />
      </svg>
    );
  }
  if (kind === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.62 23.1 24 18.1 24 12.07Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22a3.7 3.7 0 0 1-.9 1.38 3.7 3.7 0 0 1-1.38.9c-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.87 5.87 0 0 0-2.13 1.38A5.87 5.87 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.79.72 1.46 1.38 2.13.67.66 1.34 1.07 2.13 1.38.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.87 5.87 0 0 0 2.13-1.38 5.87 5.87 0 0 0 1.38-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.87 5.87 0 0 0-1.38-2.13A5.87 5.87 0 0 0 19.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32Zm0 10.16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z" />
    </svg>
  );
}

interface SocialResolutionBarProps {
  format: AdFormat;
  onChangeFormat: (format: AdFormat) => void;
  showSafeZones?: boolean;
  onToggleSafeZones?: () => void;
  title?: string;
}

export function SocialResolutionBar({
  format,
  onChangeFormat,
  showSafeZones,
  onToggleSafeZones,
  title = 'Compatibilité Réseaux Sociaux & Résolutions Exactes :',
}: SocialResolutionBarProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#140F12] p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold text-[#E7C796] pr-1 whitespace-nowrap">
          {title}
        </span>

        {SOCIAL_RESOLUTION_PRESETS.map((preset) => {
          const active = format === preset.format;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeFormat(preset.format)}
              title={`${preset.platforms} — ${preset.resolution}`}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#E11D64] bg-[#E11D64]/20 text-white shadow-sm'
                  : 'border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:border-white/25 hover:text-white'
              }`}
            >
              <span style={{ color: active ? '#FFFFFF' : preset.accent }}>
                <PlatformIcon kind={preset.icon} />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-[11px] font-bold whitespace-nowrap">{preset.label}</span>
                <span className="text-[10px] font-mono text-[#E7C796] tabular-nums">
                  {preset.format} · {preset.resolution}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {onToggleSafeZones && (
        <button
          type="button"
          onClick={onToggleSafeZones}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            showSafeZones
              ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-300'
              : 'border-white/12 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Safe Zones {showSafeZones ? 'ON' : 'OFF'}</span>
        </button>
      )}
    </div>
  );
}
