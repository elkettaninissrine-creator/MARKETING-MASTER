import fs from 'fs';
import path from 'path';
import { PublishPlatformId } from './publishScheduler.ts';

export interface SocialAccountConfig {
  platform: PublishPlatformId;
  label: string;
  envVar: string;
  secretConfigured: boolean;
  handle: string;
  accountId: string;
  webhookUrl: string;
  autoPublishEnabled: boolean;
  connected: boolean;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
}

interface StoredSocialOverride {
  handle?: string;
  accountId?: string;
  webhookUrl?: string;
  autoPublishEnabled?: boolean;
  lastTestedAt?: string | null;
  lastTestStatus?: string | null;
}

const SOCIAL_FILE = path.resolve(process.cwd(), '.adflow-social-accounts.json');

const PLATFORM_DEFS: Array<{
  platform: PublishPlatformId;
  label: string;
  envVar: string;
}> = [
  { platform: 'facebook', label: 'Facebook (Reels · Stories · Ads)', envVar: 'FACEBOOK_PAGE_TOKEN' },
  { platform: 'instagram', label: 'Instagram (Reels · Stories · Feed)', envVar: 'INSTAGRAM_ACCESS_TOKEN' },
  { platform: 'tiktok', label: 'TikTok (Vidéo · Story · Spark Ads)', envVar: 'TIKTOK_ACCESS_TOKEN' },
  { platform: 'youtube', label: 'YouTube (Shorts · Vidéo · Ads)', envVar: 'YOUTUBE_ACCESS_TOKEN' },
  { platform: 'whatsapp', label: 'WhatsApp Business (Statut · Cloud)', envVar: 'WHATSAPP_CLOUD_TOKEN' },
  { platform: 'snapchat', label: 'Snapchat (Spotlight · Story · Ads)', envVar: 'SNAPCHAT_ACCESS_TOKEN' },
  { platform: 'linkedin', label: 'LinkedIn (Vidéo · Carrousel · Ads)', envVar: 'LINKEDIN_ACCESS_TOKEN' },
  { platform: 'x', label: 'X / Twitter (Vidéo · Thread · Ads)', envVar: 'X_ACCESS_TOKEN' },
  { platform: 'pinterest', label: 'Pinterest (Épingle Vidéo · Ads)', envVar: 'PINTEREST_ACCESS_TOKEN' },
  { platform: 'telegram', label: 'Telegram (Canal · Story · Bot)', envVar: 'TELEGRAM_BOT_TOKEN' },
];

let overrides: Partial<Record<PublishPlatformId, StoredSocialOverride>> = {};
let loaded = false;

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  try {
    if (fs.existsSync(SOCIAL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SOCIAL_FILE, 'utf-8')) as Partial<
        Record<PublishPlatformId, StoredSocialOverride>
      >;
      if (parsed && typeof parsed === 'object') overrides = parsed;
    }
  } catch {
    overrides = {};
  }
}

function persistOverrides(): void {
  try {
    fs.writeFileSync(SOCIAL_FILE, JSON.stringify(overrides, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving social connections:', err);
  }
}

export function isSafePublicUrl(urlStr: string): boolean {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function listSocialConnections(): SocialAccountConfig[] {
  ensureLoaded();
  return PLATFORM_DEFS.map((def) => {
    const stored = overrides[def.platform] || {};
    const secretConfigured = Boolean(process.env[def.envVar]?.trim());
    const webhookUrl = (stored.webhookUrl || '').trim();
    const handle = (stored.handle || '').trim();
    const accountId = (stored.accountId || '').trim();
    const connected = secretConfigured || Boolean(webhookUrl);
    return {
      platform: def.platform,
      label: def.label,
      envVar: def.envVar,
      secretConfigured,
      handle,
      accountId,
      webhookUrl,
      autoPublishEnabled: Boolean(stored.autoPublishEnabled),
      connected,
      lastTestedAt: stored.lastTestedAt || null,
      lastTestStatus: stored.lastTestStatus || null,
    };
  });
}

export function updateSocialConnection(
  platform: PublishPlatformId,
  patch: {
    handle?: string;
    accountId?: string;
    webhookUrl?: string;
    autoPublishEnabled?: boolean;
  }
): SocialAccountConfig {
  ensureLoaded();
  if (!PLATFORM_DEFS.some((d) => d.platform === platform)) {
    throw new Error('Réseau social non reconnu.');
  }

  const webhook = patch.webhookUrl !== undefined ? patch.webhookUrl.trim() : overrides[platform]?.webhookUrl || '';
  if (webhook && !isSafePublicUrl(webhook)) {
    throw new Error('URL Webhook publique invalide (HTTPS/HTTP public requis).');
  }

  overrides[platform] = {
    ...(overrides[platform] || {}),
    ...(patch.handle !== undefined ? { handle: patch.handle.trim().slice(0, 80) } : {}),
    ...(patch.accountId !== undefined ? { accountId: patch.accountId.trim().slice(0, 100) } : {}),
    ...(patch.webhookUrl !== undefined ? { webhookUrl: webhook } : {}),
    ...(patch.autoPublishEnabled !== undefined
      ? { autoPublishEnabled: Boolean(patch.autoPublishEnabled) }
      : {}),
  };
  persistOverrides();
  return listSocialConnections().find((c) => c.platform === platform)!;
}

export async function testSocialConnection(platform: PublishPlatformId): Promise<{
  ok: boolean;
  message: string;
  account: SocialAccountConfig;
}> {
  ensureLoaded();
  const account = listSocialConnections().find((c) => c.platform === platform);
  if (!account) throw new Error('Réseau social introuvable.');

  const now = new Date().toISOString();
  let ok = false;
  let message = '';

  if (account.webhookUrl) {
    if (!isSafePublicUrl(account.webhookUrl)) {
      throw new Error('URL Webhook non autorisée.');
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(account.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'adflow_connection_test',
          platform: account.platform,
          handle: account.handle,
          accountId: account.accountId,
          timestamp: now,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      ok = res.ok;
      message = res.ok
        ? `Webhook ${account.label} connecté (HTTP ${res.status})`
        : `Webhook a répondu HTTP ${res.status}`;
    } catch (err) {
      ok = false;
      message = err instanceof Error ? `Erreur Webhook : ${err.message}` : 'Webhook injoignable.';
    }
  } else if (account.secretConfigured) {
    ok = true;
    message = `Token serveur ${account.envVar} détecté dans Settings > Secrets — prêt pour la diffusion.`;
  } else {
    ok = false;
    message = `Non connecté : ajoutez ${account.envVar} dans Settings > Secrets ou renseignez un Webhook Make / n8n / Zapier / Metricool.`;
  }

  overrides[platform] = {
    ...(overrides[platform] || {}),
    lastTestedAt: now,
    lastTestStatus: message,
  };
  persistOverrides();

  return {
    ok,
    message,
    account: listSocialConnections().find((c) => c.platform === platform)!,
  };
}

export function getSocialWebhooksForPlatforms(platforms: PublishPlatformId[]): Array<{
  platform: PublishPlatformId;
  webhookUrl: string;
  handle: string;
}> {
  const all = listSocialConnections();
  return all
    .filter((c) => platforms.includes(c.platform) && c.autoPublishEnabled && c.webhookUrl)
    .map((c) => ({ platform: c.platform, webhookUrl: c.webhookUrl, handle: c.handle }));
}
