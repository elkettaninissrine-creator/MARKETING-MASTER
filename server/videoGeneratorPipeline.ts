import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { checkComfyUiStatus, generateComfyUiClip } from './comfyUiClient.ts';
import { DEFAULT_ELEVENLABS_VOICE_ID, synthesizeWithVoiceEngine } from './voiceCloneService.ts';
import { saveTextToWorkspaceFolder } from './workspaceFolders.ts';

const execFileAsync = promisify(execFile);

export type VideoFormatOption = '9:16' | '16:9' | '1:1' | '4:5';
export type VideoQualityOption = '720p' | '1080p' | '4k';
export type VideoInputMode = 'idea' | 'image' | 'video';
export type VideoEngineOption = 'auto' | 'comfyui' | 'pexels' | 'local' | 'veo2' | 'seedance' | 'wan2' | 'ffmpeg';
export type MusicModeOption = 'none' | 'luxury' | 'energetic' | 'ambient';

export interface VideoSceneScriptInput {
  hookTitle?: string;
  hookSubtitle?: string;
  showcaseHeading?: string;
  showcaseSubheading?: string;
  benefitsHeading?: string;
  benefits?: string[];
  offerBadge?: string;
  ctaHeading?: string;
  ctaSubheading?: string;
  tagline?: string;
}

export interface VideoSceneCaptionInput {
  badge?: string;
  text: string;
  style?: 'hook' | 'caption' | 'cta';
}

export interface VideoPipelineRequest {
  prompt: string;
  inputMode?: VideoInputMode;
  stockQuery?: string;
  format?: string;
  exportQuality?: string;
  durationSec?: number;
  engine?: string;
  voiceoverEnabled?: boolean;
  voiceText?: string;
  voiceEngine?: 'elevenlabs' | 'aistudio';
  elevenLabsVoiceId?: string;
  musicMode?: MusicModeOption;
  artDirection?: string;
  comfyUiUrl?: string;
  sourceImageUrl?: string;
  sourceVideoUrl?: string;
  sceneSources?: string[];
  script?: VideoSceneScriptInput;
  sceneCaptions?: VideoSceneCaptionInput[];
  captionsEnabled?: boolean;
  hookVariationLabel?: string;
  clipSeedOffset?: number;
  outputFolder?: '02_videos' | '06_exports';
  filenamePrefix?: string;
}

export interface VideoFileVerification {
  exists: boolean;
  filePath: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string | null;
  hasAudio: boolean;
}

export interface FallbackTraceEntry {
  branch: 'comfyui' | 'pexels' | 'local' | 'image_motion' | 'video_remix' | 'ffmpeg_fallback' | 'elevenlabs' | 'ffmpeg_assembly';
  status: 'ok' | 'skipped' | 'fallback' | 'error';
  detail: string;
  latencyMs?: number;
}

export interface VideoPipelineResult {
  ok: true;
  videoUrl: string;
  filename: string;
  outputFolder: '02_videos' | '06_exports';
  engine: string;
  inputMode: VideoInputMode;
  sourceBranch: 'comfyui' | 'pexels' | 'local' | 'image_motion' | 'video_remix' | 'ffmpeg_fallback';
  prompt: string;
  durationSec: number;
  format: VideoFormatOption;
  exportQuality: VideoQualityOption;
  verification: VideoFileVerification;
  voiceover: {
    requested: boolean;
    engineUsed: 'elevenlabs' | 'aistudio' | 'none';
    audioUrl?: string;
    detail: string;
  };
  music: {
    mode: MusicModeOption;
    applied: boolean;
  };
  scenesAssembled?: number;
  transitionsApplied?: number;
  captions?: {
    applied: boolean;
    count: number;
    style: string;
  };
  hookVariationLabel?: string;
  fallbackTrace: FallbackTraceEntry[];
  sceneImages: string[];
}

const ALLOWED_REMOTE_VIDEO_HOSTS = new Set([
  'api.pexels.com',
  'videos.pexels.com',
  'images.pexels.com',
  'player.vimeo.com',
  'cdn.pixabay.com',
  'pixabay.com',
  'assets.mixkit.co',
  'image.pollinations.ai',
]);

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export function getFfmpegBinary(): string {
  return process.env.FFMPEG_PATH?.trim() || 'ffmpeg';
}

export function getFfprobeBinary(): string {
  if (process.env.FFPROBE_PATH?.trim()) return process.env.FFPROBE_PATH.trim();
  const ffmpegPath = process.env.FFMPEG_PATH?.trim();
  if (ffmpegPath && ffmpegPath.toLowerCase().includes('ffmpeg')) {
    return ffmpegPath.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1');
  }
  return 'ffprobe';
}

/**
 * Strict URL validation:
 * - Allows http:// ONLY for 127.0.0.1 or localhost (ComfyUI / local bridge).
 * - Allows https:// ONLY for verified official media hosts (or Pexels/Pixabay CDNs).
 * - Blocks javascript:, file:, metadata IPs (169.254.169.254), and SSRF hosts.
 */
export function validateSafeMediaUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'URL invalide (utilisez http://127.0.0.1:... ou https://...).' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host === '169.254.169.254' || host === 'metadata.google.internal' || host === '0.0.0.0') {
    return { ok: false, reason: 'Hôte réseau bloqué pour des raisons de sécurité.' };
  }

  if (parsed.protocol === 'http:') {
    if (host === '127.0.0.1' || host === 'localhost') {
      return { ok: true, url: parsed };
    }
    return { ok: false, reason: 'http:// est autorisé uniquement pour 127.0.0.1 ou localhost.' };
  }

  if (parsed.protocol === 'https:') {
    const isExactAllowed = ALLOWED_REMOTE_VIDEO_HOSTS.has(host);
    const isPexelsCdn = host.endsWith('.pexels.com') || host.endsWith('.vimeocdn.com');
    const isPixabayCdn = host.endsWith('.pixabay.com');
    if (isExactAllowed || isPexelsCdn || isPixabayCdn) {
      return { ok: true, url: parsed };
    }
    return { ok: false, reason: `Hôte HTTPS non autorisé pour le téléchargement média : ${host}` };
  }

  return { ok: false, reason: 'Seuls les protocoles http:// (local) et https:// sont autorisés.' };
}

export function validateSafeComfyUrl(rawUrl?: string): string {
  const candidate = (rawUrl || process.env.COMFYUI_URL || 'http://127.0.0.1:8188').trim().replace(/\/+$/, '');
  const checked = validateSafeMediaUrl(candidate);
  if (!checked.ok) {
    return 'http://127.0.0.1:8188';
  }
  const host = checked.url.hostname.toLowerCase();
  if (checked.url.protocol === 'http:' && (host === '127.0.0.1' || host === 'localhost')) {
    return checked.url.toString().replace(/\/+$/, '');
  }
  return 'http://127.0.0.1:8188';
}

export function normalizeVideoFormatAndResolution(
  rawFormat?: string,
  rawQuality?: string
): { format: VideoFormatOption; exportQuality: VideoQualityOption; width: number; height: number } {
  const format: VideoFormatOption =
    rawFormat === '16:9' || rawFormat === '1:1' || rawFormat === '4:5' ? rawFormat : '9:16';
  const qLower = String(rawQuality || '720p').toLowerCase();
  const exportQuality: VideoQualityOption =
    qLower === '4k' || qLower === '2160p' ? '4k' : qLower === '1080p' ? '1080p' : '720p';

  const matrix: Record<VideoFormatOption, Record<VideoQualityOption, [number, number]>> = {
    '9:16': { '720p': [720, 1280], '1080p': [1080, 1920], '4k': [2160, 3840] },
    '4:5': { '720p': [720, 900], '1080p': [1080, 1350], '4k': [2160, 2700] },
    '1:1': { '720p': [720, 720], '1080p': [1080, 1080], '4k': [2160, 2160] },
    '16:9': { '720p': [1280, 720], '1080p': [1920, 1080], '4k': [3840, 2160] },
  };
  const [width, height] = matrix[format][exportQuality];
  return { format, exportQuality, width, height };
}

/**
 * Resolves a local workspace media path (strictly confined inside studio-workspace/ or public/)
 * or decodes a data:image/* / data:video/* URL into tempDir.
 */
async function resolveInputAssetToLocalFile(
  rawSource: string,
  kind: 'image' | 'video',
  tempDir: string
): Promise<string | null> {
  const trimmed = rawSource.trim();
  if (!trimmed) return null;

  // 1. Base64 data URL (uploaded or camera-captured photo/video)
  if (trimmed.startsWith('data:')) {
    const match = trimmed.match(/^data:(image|video)\/([a-z0-9.+-]+);base64,(.+)$/i);
    if (!match) return null;
    const mediaKind = match[1].toLowerCase();
    if (mediaKind !== kind) return null;
    const extRaw = match[2].toLowerCase().replace('jpeg', 'jpg').replace('quicktime', 'mov');
    const safeExt = /^[a-z0-9]{2,5}$/.test(extRaw) ? extRaw : kind === 'image' ? 'png' : 'mp4';
    const buf = Buffer.from(match[3], 'base64');
    if (buf.length < 512) return null;
    const dest = path.join(tempDir, `uploaded_${kind}_${Date.now()}.${safeExt}`);
    fs.writeFileSync(dest, buf);
    return dest;
  }

  // 2. Local static workspace or public URL (e.g. /studio-workspace/02_videos/... or /assets/...)
  if (trimmed.startsWith('/studio-workspace/') || trimmed.startsWith('/assets/')) {
    const cleanRel = trimmed.replace(/^\/+/, '');
    if (cleanRel.includes('..') || cleanRel.includes('\0')) return null;
    const baseRoot = trimmed.startsWith('/assets/')
      ? path.resolve(process.cwd(), 'public')
      : path.resolve(process.cwd());
    const resolved = path.resolve(baseRoot, cleanRel);
    if (!resolved.startsWith(baseRoot + path.sep)) return null;
    if (fs.existsSync(resolved) && fs.statSync(resolved).size >= 1024) {
      return resolved;
    }
    return null;
  }

  // 3. Verified remote or localhost HTTP/HTTPS URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const checked = validateSafeMediaUrl(trimmed);
    if (!checked.ok) return null;
    const dest = path.join(tempDir, `remote_${kind}_${Date.now()}.${kind === 'image' ? 'png' : 'mp4'}`);
    try {
      await downloadVerifiedMedia(trimmed, dest);
      return dest;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Verifies a video file on disk:
 * 1. Exists on disk
 * 2. Size strictly > 1024 bytes (never 0 bytes or truncated header)
 * 3. ffprobe confirms a valid video stream AND duration > 0 seconds
 */
export async function verifyMp4Integrity(
  filePath: string,
  minSizeBytes = 1024
): Promise<VideoFileVerification> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Fichier vidéo introuvable sur disque : ${path.basename(filePath)}`);
  }

  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size < minSizeBytes) {
    throw new Error(
      `Fichier vidéo vide ou trop petit (${stat.size} octets, minimum requis ${minSizeBytes} octets) : ${path.basename(filePath)}`
    );
  }

  const ffprobeBin = getFfprobeBinary();
  let stdout = '';
  try {
    const result = await execFileAsync(
      ffprobeBin,
      ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', filePath],
      { timeout: 15000 }
    );
    stdout = result.stdout;
  } catch (err) {
    throw new Error(
      `Vérification ffprobe échouée sur ${path.basename(filePath)} : ${err instanceof Error ? err.message : 'flux invalide'}`
    );
  }

  const parsed = JSON.parse(stdout || '{}') as {
    format?: { duration?: string; size?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      duration?: string;
    }>;
  };

  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');

  if (!videoStream) {
    throw new Error(`Aucun flux vidéo valide détecté par ffprobe dans ${path.basename(filePath)}.`);
  }

  const durationSec = Number(parsed.format?.duration || videoStream.duration || 0);
  if (!Number.isFinite(durationSec) || durationSec <= 0.1) {
    throw new Error(`Durée vidéo invalide (${durationSec}s) dans ${path.basename(filePath)}.`);
  }

  const width = Number(videoStream.width || 0);
  const height = Number(videoStream.height || 0);
  if (width <= 0 || height <= 0) {
    throw new Error(`Dimensions vidéo invalides (${width}x${height}) dans ${path.basename(filePath)}.`);
  }

  return {
    exists: true,
    filePath,
    sizeBytes: stat.size,
    durationSec: Number(durationSec.toFixed(2)),
    width,
    height,
    videoCodec: videoStream.codec_name || 'unknown',
    audioCodec: audioStream?.codec_name || null,
    hasAudio: Boolean(audioStream),
  };
}

/**
 * Downloads a verified remote or loopback media URL to a local file and checks size > 0 bytes.
 */
async function downloadVerifiedMedia(
  urlStr: string,
  destPath: string,
  headers?: Record<string, string>,
  timeoutMs = 18000
): Promise<{ sizeBytes: number; contentType: string }> {
  const checked = validateSafeMediaUrl(urlStr);
  if (!checked.ok) {
    throw new Error(checked.reason);
  }

  const res = await fetch(checked.url.toString(), {
    headers: { 'User-Agent': 'HIDERN-V1-Video-Engine/1.0', ...(headers || {}) },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`Téléchargement média HTTP ${res.status} depuis ${checked.url.hostname}`);
  }

  const finalCheck = validateSafeMediaUrl(res.url);
  if (!finalCheck.ok) {
    throw new Error(`Redirection bloquée : ${finalCheck.reason}`);
  }

  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (buf.length < 1024) {
    throw new Error(`Média téléchargé vide ou trop petit (${buf.length} octets).`);
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);

  const stat = fs.statSync(destPath);
  if (stat.size < 1024) {
    throw new Error(`Écriture média incomplète (${stat.size} octets).`);
  }

  return {
    sizeBytes: stat.size,
    contentType: res.headers.get('content-type') || 'application/octet-stream',
  };
}

/**
 * Scans local video/media directories including E:\MARKETING-MASTER\modules\video-ai-repos
 * and workspace folders for non-empty local video or image files.
 */
export function scanLocalVideoCandidates(): {
  scannedDirs: Array<{ dir: string; exists: boolean; fileCount: number }>;
  videoFiles: string[];
  imageFiles: string[];
} {
  const candidateDirs = [
    process.env.LOCAL_VIDEO_REPOS_DIR?.trim(),
    'E:\\MARKETING-MASTER\\modules\\video-ai-repos',
    path.join(process.cwd(), 'modules', 'video-ai-repos'),
    path.join(process.cwd(), 'studio-workspace', '02_videos'),
    path.join(process.cwd(), 'studio-workspace', '01_images'),
    path.join(process.cwd(), 'studio-workspace', '12_imports_pc'),
  ].filter((d): d is string => Boolean(d));

  const seenDirs = new Set<string>();
  const scannedDirs: Array<{ dir: string; exists: boolean; fileCount: number }> = [];
  const videoFiles: string[] = [];
  const imageFiles: string[] = [];

  const walk = (dir: string, depth: number): number => {
    if (depth > 3) return 0;
    let found = 0;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return 0;
    }

    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name.startsWith('hidern_video_')) {
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        found += walk(fullPath, depth + 1);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (VIDEO_EXTENSIONS.has(ext) || IMAGE_EXTENSIONS.has(ext)) {
          try {
            const stat = fs.statSync(fullPath);
            if (stat.size >= 4096) {
              if (VIDEO_EXTENSIONS.has(ext)) videoFiles.push(fullPath);
              else imageFiles.push(fullPath);
              found += 1;
            }
          } catch {
            // skip unreadable file
          }
        }
      }
      if (videoFiles.length + imageFiles.length >= 60) break;
    }
    return found;
  };

  for (const dir of candidateDirs) {
    const key = path.resolve(dir).toLowerCase();
    if (seenDirs.has(key)) continue;
    seenDirs.add(key);

    const exists = fs.existsSync(dir);
    if (!exists) {
      scannedDirs.push({ dir, exists: false, fileCount: 0 });
      continue;
    }
    const count = walk(dir, 0);
    scannedDirs.push({ dir, exists: true, fileCount: count });
  }

  return { scannedDirs, videoFiles, imageFiles };
}

/**
 * Generates a guaranteed animated procedural video clip via FFmpeg when external sources
 * are unavailable. Supports distinct per-scene lighting & motion vectors (`sceneIndex = 0..4`).
 */
async function synthesizeProceduralMotionClip(
  destPath: string,
  width: number,
  height: number,
  durationSec: number,
  artDirection?: string,
  sceneIndex = 0
): Promise<void> {
  const ffmpegBin = getFfmpegBinary();
  const baseW = Math.min(width, 720);
  const baseH = Math.min(height, 1280);
  const phase = (sceneIndex % 5) * 1.15;
  const speed = 0.75 + (sceneIndex % 3) * 0.22;
  const dirSign = sceneIndex % 2 === 0 ? '+' : '-';

  let filterSource = `color=c=#0D0B0E:s=${baseW}x${baseH}:r=24:d=${durationSec},geq=r='clip(${22 + sceneIndex * 8}+78*sin(T*${speed}+${phase}+X*0.004)+52*cos(T*0.6${dirSign}Y*0.003),12,232)':g='clip(${14 + sceneIndex * 4}+34*sin(T*0.7+${phase}+Y*0.004)+28*cos(T*0.5+X*0.003),10,175)':b='clip(${24 + (4 - sceneIndex) * 7}+52*cos(T*0.8+${phase}+X*0.003${dirSign}Y*0.003),14,155)'`;
  if (artDirection === 'champagne') {
    filterSource = `color=c=#1A140C:s=${baseW}x${baseH}:r=24:d=${durationSec},geq=r='clip(${46 + sceneIndex * 7}+82*sin(T*${speed}+${phase}+X*0.003)+46*cos(T*0.5${dirSign}Y*0.003),24,242)':g='clip(${34 + sceneIndex * 5}+64*sin(T*0.6+${phase}+Y*0.003)+38*cos(T*0.4+X*0.003),18,210)':b='clip(${18 + sceneIndex * 3}+34*cos(T*0.5+${phase}+X*0.002${dirSign}Y*0.003),10,132)'`;
  } else if (artDirection === 'minimal-light') {
    filterSource = `color=c=#ECEAE4:s=${baseW}x${baseH}:r=24:d=${durationSec},geq=r='clip(${214 + (sceneIndex % 3) * 4}+24*sin(T*${speed}+${phase}+X*0.003)+10*cos(T*0.5${dirSign}Y*0.002),182,250)':g='clip(${210 + (sceneIndex % 3) * 4}+22*sin(T*0.5+${phase}+Y*0.003)+10*cos(T*0.4+X*0.002),180,248)':b='clip(${205 + (sceneIndex % 2) * 6}+20*cos(T*0.6+${phase}+X*0.002),175,245)'`;
  } else if (artDirection === 'cobalt-tech') {
    filterSource = `color=c=#061224:s=${baseW}x${baseH}:r=24:d=${durationSec},geq=r='clip(${14 + sceneIndex * 5}+34*sin(T*${speed}+${phase}+X*0.004),8,125)':g='clip(${34 + sceneIndex * 6}+68*sin(T*0.7+${phase}+Y*0.004)+30*cos(T*0.5+X*0.003),16,205)':b='clip(${64 + (4 - sceneIndex) * 8}+96*cos(T*0.8+${phase}+X*0.003${dirSign}Y*0.003)+38*sin(T*0.6+Y*0.004),30,248)'`;
  }

  await execFileAsync(
    ffmpegBin,
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      filterSource,
      '-t',
      String(durationSec),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'ultrafast',
      '-r',
      '24',
      destPath,
    ],
    { timeout: 45000 }
  );
}

/**
 * Converts a still image into a smooth animated Ken Burns clip with 5 distinct camera presets
 * (zoom-in, pan-right, zoom-out reveal, pan-left, dramatic hero push).
 */
async function imageToMotionVideo(
  imagePath: string,
  destPath: string,
  width: number,
  height: number,
  durationSec: number,
  motionPresetIndex = 0
): Promise<void> {
  const ffmpegBin = getFfmpegBinary();
  const fps = 24;
  const totalFrames = Math.max(24, Math.round(durationSec * fps));
  const workW = Math.min(width, 960);
  const workH = Math.min(height, 1706);
  const evenW = workW % 2 === 0 ? workW : workW - 1;
  const evenH = workH % 2 === 0 ? workH : workH - 1;
  const preset = Math.abs(motionPresetIndex) % 5;

  let zoomExpr = "min(zoom+0.0020,1.22)";
  let xExpr = "iw/2-(iw/zoom/2)";
  let yExpr = "ih/2-(ih/zoom/2)";

  if (preset === 1) {
    // Showcase: smooth horizontal pan left-to-right at subtle zoom
    zoomExpr = "1.16";
    xExpr = `max(0,min(iw-iw/zoom,(iw-iw/zoom)*(on/${totalFrames})))`;
    yExpr = "ih/2-(ih/zoom/2)";
  } else if (preset === 2) {
    // Benefits: smooth zoom-out reveal
    zoomExpr = `max(1.02,1.24-0.22*(on/${totalFrames}))`;
    xExpr = "iw/2-(iw/zoom/2)";
    yExpr = "ih/2-(ih/zoom/2)";
  } else if (preset === 3) {
    // Offer: smooth horizontal pan right-to-left with gentle vertical lift
    zoomExpr = "1.18";
    xExpr = `max(0,min(iw-iw/zoom,(iw-iw/zoom)*(1-on/${totalFrames})))`;
    yExpr = `max(0,min(ih-ih/zoom,(ih-ih/zoom)*(0.55-0.12*(on/${totalFrames}))))`;
  } else if (preset === 4) {
    // CTA: dramatic hero push-in
    zoomExpr = `min(1.26,1.02+0.24*(on/${totalFrames}))`;
    xExpr = "iw/2-(iw/zoom/2)";
    yExpr = `max(0,min(ih-ih/zoom,(ih-ih/zoom)*(0.48-0.08*(on/${totalFrames}))))`;
  }

  const vf = `scale=${evenW * 2}:${evenH * 2}:force_original_aspect_ratio=increase,crop=${evenW * 2}:${evenH * 2},zoompan=z='${zoomExpr}':d=${totalFrames}:x='${xExpr}':y='${yExpr}':s=${evenW}x${evenH}:fps=${fps},format=yuv420p`;

  await execFileAsync(
    ffmpegBin,
    [
      '-y',
      '-loop',
      '1',
      '-i',
      imagePath,
      '-vf',
      vf,
      '-t',
      String(durationSec),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'veryfast',
      destPath,
    ],
    { timeout: 60000 }
  );
}

/**
 * Synthesizes a clean ambient background audio bed using FFmpeg when musicMode !== 'none'.
 */
async function synthesizeMusicBed(
  destAudioPath: string,
  durationSec: number,
  mode: MusicModeOption
): Promise<void> {
  const ffmpegBin = getFfmpegBinary();
  const baseFreq = mode === 'energetic' ? 220 : mode === 'luxury' ? 174 : 146;
  const harmFreq = mode === 'energetic' ? 330 : mode === 'luxury' ? 261 : 220;
  const fadeOutStart = Math.max(0.5, durationSec - 1.2);
  const filter = `sine=frequency=${baseFreq}:duration=${durationSec}[s1];sine=frequency=${harmFreq}:duration=${durationSec}[s2];[s1][s2]amix=inputs=2:weights=0.6 0.4,lowpass=f=650,volume=0.09,afade=t=in:st=0:d=0.6,afade=t=out:st=${fadeOutStart}:d=1.1`;

  await execFileAsync(
    ffmpegBin,
    ['-y', '-f', 'lavfi', '-i', filter, '-c:a', 'aac', '-b:a', '128k', destAudioPath],
    { timeout: 20000 }
  );
}

/**
 * Queries Pexels Video Search API (server-side key only) and downloads up to `targetCount`
 * distinct verified MP4 clips in parallel so every timeline scene gets fresh B-roll footage.
 */
async function sourceMultipleFromPexels(
  searchTerm: string,
  format: VideoFormatOption,
  tempDir: string,
  targetCount = 5,
  seedOffset = 0
): Promise<Array<{ localPath: string; remoteUrl: string; sizeBytes: number }>> {
  const pexelsKey = process.env.PEXELS_API_KEY?.trim();
  if (!pexelsKey || targetCount <= 0) return [];

  const orientation = format === '16:9' ? 'landscape' : format === '1:1' ? 'square' : 'portrait';
  const queries = [
    searchTerm,
    `${searchTerm} close up`,
    'cinematic luxury studio lifestyle',
    'modern commercial product motion',
  ];

  const candidateLinks: Array<{ id: number; link: string }> = [];
  const seenIds = new Set<number>();

  for (const q of queries) {
    if (candidateLinks.length >= targetCount + seedOffset + 6) break;
    try {
      const apiUrl = `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=${orientation}&per_page=12`;
      const res = await fetch(apiUrl, {
        headers: { Authorization: pexelsKey },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;

      const data = (await res.json()) as {
        videos?: Array<{
          id?: number;
          video_files?: Array<{ quality?: string; link?: string; width?: number; file_type?: string }>;
        }>;
      };

      for (const vid of data.videos || []) {
        const vidId = Number(vid.id || 0);
        if (vidId && seenIds.has(vidId)) continue;
        const files = (vid.video_files || []).filter((f) => f.link && (!f.file_type || f.file_type.includes('mp4')));
        if (files.length === 0) continue;
        // Prefer 720-1280px MP4 for crisp quality + fast download
        const chosen =
          files.find((f) => (f.width || 0) >= 720 && (f.width || 0) <= 1280) ||
          files.find((f) => (f.width || 0) >= 540 && (f.width || 0) <= 1920) ||
          files.find((f) => f.quality === 'hd') ||
          files[0];
        if (!chosen?.link) continue;
        if (vidId) seenIds.add(vidId);
        candidateLinks.push({ id: vidId || candidateLinks.length + 1, link: chosen.link });
      }
    } catch {
      // Try next query
    }
  }

  if (candidateLinks.length === 0) return [];

  // Rotate candidates by seedOffset so batch variations use distinct footage
  const rotated: Array<{ id: number; link: string }> = [];
  const startIdx = seedOffset % candidateLinks.length;
  for (let i = 0; i < candidateLinks.length; i++) {
    rotated.push(candidateLinks[(startIdx + i) % candidateLinks.length]);
  }

  const verifiedClips: Array<{ localPath: string; remoteUrl: string; sizeBytes: number }> = [];
  const batchToTry = rotated.slice(0, Math.min(rotated.length, targetCount + 3));

  const downloads = await Promise.allSettled(
    batchToTry.map(async (item, idx) => {
      const dest = path.join(tempDir, `pexels_scene_${idx}_${Date.now()}.mp4`);
      try {
        const dl = await downloadVerifiedMedia(item.link, dest, undefined, 14000);
        await verifyMp4Integrity(dest);
        return { localPath: dest, remoteUrl: item.link, sizeBytes: dl.sizeBytes };
      } catch {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        return null;
      }
    })
  );

  for (const outcome of downloads) {
    if (outcome.status === 'fulfilled' && outcome.value) {
      verifiedClips.push(outcome.value);
      if (verifiedClips.length >= targetCount) break;
    }
  }

  return verifiedClips;
}

/**
 * Probes an audio file duration in seconds via ffprobe so burned-in captions can sync
 * precisely with ElevenLabs / AI Studio TTS voiceover playback.
 */
async function probeAudioDurationSec(audioPath: string): Promise<number> {
  try {
    const ffprobeBin = getFfprobeBinary();
    const { stdout } = await execFileAsync(
      ffprobeBin,
      ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', audioPath],
      { timeout: 10000 }
    );
    const parsed = JSON.parse(stdout || '{}') as {
      format?: { duration?: string };
      streams?: Array<{ duration?: string }>;
    };
    const raw = Number(parsed.format?.duration || parsed.streams?.[0]?.duration || 0);
    return Number.isFinite(raw) && raw > 0.2 ? Number(raw.toFixed(2)) : 0;
  } catch {
    return 0;
  }
}

interface FiveSceneTimeline {
  sceneCount: number;
  transitionSec: number;
  rawDurations: number[];
  clipDurations: number[];
  sceneStarts: number[];
  sceneEnds: number[];
  xfadeOffsets: number[];
  transitions: string[];
}

function computeFiveSceneTimeline(durationSec: number, seedOffset = 0): FiveSceneTimeline {
  const weights = [0.18, 0.24, 0.22, 0.18, 0.18];
  const transitionSec =
    durationSec <= 4
      ? 0.25
      : Number(Math.min(0.45, Math.max(0.28, durationSec * 0.028)).toFixed(2));

  const rawDurations = weights.map((w) => Number((durationSec * w).toFixed(3)));
  const sumFirst4 = rawDurations.slice(0, 4).reduce((a, b) => a + b, 0);
  rawDurations[4] = Number(Math.max(0.5, durationSec - sumFirst4).toFixed(3));

  const sceneStarts: number[] = [];
  const sceneEnds: number[] = [];
  let cursor = 0;
  for (let i = 0; i < 5; i++) {
    sceneStarts.push(Number(cursor.toFixed(3)));
    cursor += rawDurations[i];
    sceneEnds.push(Number(Math.min(durationSec, cursor).toFixed(3)));
  }

  // Each of the first 4 clips extends by transitionSec so the 4 xfade overlaps yield exact durationSec
  const clipDurations = rawDurations.map((d, idx) =>
    Number((idx < 4 ? d + transitionSec : d).toFixed(3))
  );
  const xfadeOffsets = [
    sceneEnds[0],
    sceneEnds[1],
    sceneEnds[2],
    sceneEnds[3],
  ];

  const transitionSets = [
    ['smoothleft', 'fade', 'dissolve', 'fadeblack'],
    ['fade', 'smoothright', 'wipeleft', 'dissolve'],
    ['dissolve', 'fadeblack', 'smoothleft', 'fade'],
  ];
  const transitions = transitionSets[Math.abs(seedOffset) % transitionSets.length];

  return {
    sceneCount: 5,
    transitionSec,
    rawDurations,
    clipDurations,
    sceneStarts,
    sceneEnds,
    xfadeOffsets,
    transitions,
  };
}

function formatAssTimestamp(sec: number): string {
  const clamped = Math.max(0, sec);
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const centis = Math.min(99, Math.round((clamped - Math.floor(clamped)) * 100));
  return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function sanitizeAssText(raw: string): string {
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\\/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapAssCaption(raw: string, maxCharsPerLine: number, maxLines = 2): string {
  const clean = sanitizeAssText(raw);
  if (!clean) return '';
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxCharsPerLine ? word.slice(0, maxCharsPerLine) : word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines).join('\\N');
}

function splitSpeechIntoCaptionChunks(text: string, maxWordsPerChunk = 6): string[] {
  const clean = sanitizeAssText(text);
  if (!clean) return [];
  const sentences = clean
    .split(/(?<=[.!?·—])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length <= maxWordsPerChunk) {
      chunks.push(words.join(' '));
    } else {
      for (let i = 0; i < words.length; i += maxWordsPerChunk) {
        const slice = words.slice(i, i + maxWordsPerChunk).join(' ');
        if (slice) chunks.push(slice);
      }
    }
  }
  return chunks.slice(0, 12);
}

/**
 * Generates an ASS subtitle file positioned strictly inside centered TikTok/Reels safe zones
 * and timed to the 5 timeline scenes + actual ElevenLabs/AI Studio voiceover duration.
 */
function buildSyncedTikTokAssFile(params: {
  tempDir: string;
  width: number;
  height: number;
  format: VideoFormatOption;
  durationSec: number;
  timeline: FiveSceneTimeline;
  prompt: string;
  voiceText?: string;
  voiceDurationSec?: number;
  script?: VideoSceneScriptInput;
  sceneCaptions?: VideoSceneCaptionInput[];
  hookVariationLabel?: string;
}): { assPath: string; cueCount: number } {
  const {
    tempDir,
    width,
    height,
    format,
    durationSec,
    timeline,
    prompt,
    voiceText,
    voiceDurationSec = 0,
    script,
    sceneCaptions,
    hookVariationLabel,
  } = params;

  const isVertical = format === '9:16';
  const maxCharsPerLine = isVertical ? 22 : format === '16:9' ? 36 : 26;

  interface TimedCue {
    startSec: number;
    endSec: number;
    text: string;
    style: 'Hook' | 'Caption' | 'CTA';
  }

  const cues: TimedCue[] = [];

  // Build ordered caption items from highest-fidelity source available
  if (Array.isArray(sceneCaptions) && sceneCaptions.length > 0) {
    const valid = sceneCaptions.filter((c) => c && sanitizeAssText(c.text));
    const windowSec = voiceDurationSec > 0.8 ? Math.min(durationSec - 0.15, Math.max(voiceDurationSec, durationSec * 0.8)) : durationSec;
    const totalWeight = valid.reduce((sum, c) => sum + Math.max(8, sanitizeAssText(c.text).length), 0) || 1;
    let t = 0.08;
    valid.forEach((c, idx) => {
      const share = (Math.max(8, sanitizeAssText(c.text).length) / totalWeight) * (windowSec - 0.16);
      const end = idx === valid.length - 1 ? durationSec - 0.12 : Math.min(durationSec - 0.15, t + Math.max(0.7, share));
      const style: 'Hook' | 'Caption' | 'CTA' =
        c.style === 'hook' || idx === 0
          ? 'Hook'
          : c.style === 'cta' || idx === valid.length - 1
            ? 'CTA'
            : 'Caption';
      const label = c.badge ? `${c.badge.toUpperCase()} · ${c.text}` : c.text;
      cues.push({ startSec: t, endSec: Math.max(t + 0.5, end), text: label, style });
      t = end;
    });
  } else if (script && (script.hookTitle || script.ctaHeading || script.showcaseHeading)) {
    const sceneTexts: Array<{ text: string; style: 'Hook' | 'Caption' | 'CTA' }> = [
      {
        text: [script.hookTitle, script.hookSubtitle].filter(Boolean).join(' — ') || prompt.slice(0, 60),
        style: 'Hook',
      },
      {
        text: [script.showcaseHeading, script.showcaseSubheading].filter(Boolean).join(' · ') || 'Qualité Studio & Finition Premium',
        style: 'Caption',
      },
      {
        text:
          (Array.isArray(script.benefits) && script.benefits.filter(Boolean).slice(0, 2).join(' • ')) ||
          script.benefitsHeading ||
          'Résultats immédiats',
        style: 'Caption',
      },
      {
        text: [script.offerBadge, script.tagline].filter(Boolean).join(' · ') || 'Offre Limitée Disponible',
        style: 'Caption',
      },
      {
        text: [script.ctaHeading, script.ctaSubheading].filter(Boolean).join(' — ') || 'Commandez Maintenant',
        style: 'CTA',
      },
    ];

    // If voiceover exists, sync timing proportionally to voiceDurationSec while holding CTA to end
    const useVoiceSync = voiceDurationSec > 0.8 && voiceDurationSec < durationSec * 0.96;
    if (useVoiceSync) {
      const weights = sceneTexts.map((s) => Math.max(10, sanitizeAssText(s.text).length));
      const totalW = weights.reduce((a, b) => a + b, 0) || 1;
      let cursor = 0.08;
      sceneTexts.forEach((s, idx) => {
        const dur = ((weights[idx] / totalW) * Math.max(2, voiceDurationSec - 0.16));
        const end = idx === 4 ? durationSec - 0.12 : Math.min(durationSec - 0.4, cursor + Math.max(0.65, dur));
        cues.push({ startSec: cursor, endSec: Math.max(cursor + 0.45, end), text: s.text, style: s.style });
        cursor = end;
      });
    } else {
      for (let i = 0; i < 5; i++) {
        cues.push({
          startSec: Math.max(0.06, timeline.sceneStarts[i] + 0.06),
          endSec: Math.max(timeline.sceneStarts[i] + 0.5, timeline.sceneEnds[i] - 0.08),
          text: sceneTexts[i].text,
          style: sceneTexts[i].style,
        });
      }
    }
  } else {
    const rawSpeech = (voiceText && voiceText.trim()) || prompt;
    const chunks = splitSpeechIntoCaptionChunks(rawSpeech, isVertical ? 5 : 7);
    const effectiveChunks =
      chunks.length >= 2
        ? chunks
        : [
            hookVariationLabel ? `${hookVariationLabel} : ${prompt.slice(0, 40)}` : prompt.slice(0, 52),
            'Qualité professionnelle · Rendu Studio',
            'Des résultats visibles dès le premier jour',
            'Offre exclusive disponible maintenant',
            'Passez à l’action dès aujourd’hui',
          ];

    const speakingWindow =
      voiceDurationSec > 0.8 ? Math.min(durationSec - 0.15, voiceDurationSec) : durationSec - 0.12;
    const totalChars = effectiveChunks.reduce((sum, ch) => sum + Math.max(8, ch.length), 0) || 1;
    let cursor = 0.08;
    effectiveChunks.forEach((ch, idx) => {
      const share = (Math.max(8, ch.length) / totalChars) * Math.max(1.5, speakingWindow - 0.16);
      const isLast = idx === effectiveChunks.length - 1;
      const end = isLast ? durationSec - 0.12 : Math.min(durationSec - 0.2, cursor + Math.max(0.55, share));
      const style: 'Hook' | 'Caption' | 'CTA' = idx === 0 ? 'Hook' : isLast ? 'CTA' : 'Caption';
      cues.push({ startSec: cursor, endSec: Math.max(cursor + 0.45, end), text: ch, style });
      cursor = end;
    });
  }

  // TikTok / Reels safe-zone margins:
  // Vertical 9:16 reserves top 13% (header), right 16% (like/share rail), bottom 24% (description/nav bar)
  const marginL = Math.round(width * (isVertical ? 0.11 : 0.08));
  const marginR = Math.round(width * (isVertical ? 0.16 : 0.08));
  const marginVCaption = Math.round(height * (isVertical ? 0.27 : 0.13));
  const marginVHook = Math.round(height * (isVertical ? 0.31 : 0.16));

  const baseFont = Math.round(Math.min(width, height) * (isVertical ? 0.056 : 0.052));
  const hookFont = Math.round(baseFont * 1.08);
  const ctaFont = Math.round(baseFont * 1.04);
  const boxPadding = Math.max(8, Math.round(baseFont * 0.24));

  const assHeader = [
    '[Script Info]',
    'Title: HIDERN V1 Safe-Zone Captions',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    // Hook: warm gold text on dark charcoal translucent pill box
    `Style: Hook,Liberation Sans,${hookFont},&H0096C7E7,&H00FFFFFF,&H520E0A0D,&H520E0A0D,-1,0,0,0,100,100,0.4,0,3,${boxPadding},0,2,${marginL},${marginR},${marginVHook},1`,
    // Caption: crisp pure white text on sleek dark translucent pill box
    `Style: Caption,Liberation Sans,${baseFont},&H00FFFFFF,&H0096C7E7,&H5C0B090E,&H5C0B090E,-1,0,0,0,100,100,0.3,0,3,${boxPadding},0,2,${marginL},${marginR},${marginVCaption},1`,
    // CTA: bold pure white text on rich rose-crimson translucent pill box
    `Style: CTA,Liberation Sans,${ctaFont},&H00FFFFFF,&H0096C7E7,&H305E19C9,&H305E19C9,-1,0,0,0,100,100,0.5,0,3,${boxPadding},0,2,${marginL},${marginR},${marginVCaption},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  const dialogueLines = cues
    .map((cue) => {
      const wrapped = wrapAssCaption(cue.text, maxCharsPerLine, 2);
      if (!wrapped) return '';
      const prefix = cue.style === 'Hook' ? '{\\fad(100,120)}' : '{\\fad(120,120)}';
      return `Dialogue: 0,${formatAssTimestamp(cue.startSec)},${formatAssTimestamp(cue.endSec)},${cue.style},,0,0,0,,${prefix}${wrapped}`;
    })
    .filter(Boolean);

  const assPath = path.join(tempDir, `tiktok_captions_${Date.now()}.ass`);
  fs.writeFileSync(assPath, [...assHeader, ...dialogueLines, ''].join('\n'), 'utf8');
  return { assPath, cueCount: dialogueLines.length };
}

function escapeFfmpegFilterPath(filePath: string): string {
  return filePath
    .replace(/\\/g, '/')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'");
}

/**
 * Generates voiceover audio file on disk (prefers ElevenLabs when configured, falls back to AI Studio TTS).
 */
async function generateVoiceoverFile(
  text: string,
  preferredEngine: 'elevenlabs' | 'aistudio',
  elevenLabsVoiceId: string | undefined,
  tempDir: string
): Promise<{ audioPath: string; savedFileUrl: string; engineUsed: 'elevenlabs' | 'aistudio'; detail: string } | null> {
  const cleanText = text.trim().slice(0, 900);
  if (!cleanText) return null;

  const elKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = elevenLabsVoiceId?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;

  if (preferredEngine === 'elevenlabs' && elKey) {
    try {
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': elKey,
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text: cleanText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.5, similarity_boost: 0.8 },
          }),
          signal: AbortSignal.timeout(15000),
        }
      );

      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 512) {
          const audioFilename = `elevenlabs_vo_${Date.now()}.mp3`;
          const workspaceAudioDir = path.join(process.cwd(), 'studio-workspace', '05_audio');
          fs.mkdirSync(workspaceAudioDir, { recursive: true });
          const savedPath = path.join(workspaceAudioDir, audioFilename);
          fs.writeFileSync(savedPath, buf);
          return {
            audioPath: savedPath,
            savedFileUrl: `/studio-workspace/05_audio/${audioFilename}`,
            engineUsed: 'elevenlabs',
            detail: `Voix ElevenLabs générée (${Math.round(buf.length / 1024)} Ko, voix ${voiceId.slice(0, 8)}).`,
          };
        }
      }
    } catch {
      // Fallback to AI Studio TTS below
    }
  }

  try {
    const ttsRes = await synthesizeWithVoiceEngine({
      text: cleanText,
      engine: 'aistudio',
    });
    const rel = ttsRes.savedFileUrl.replace(/^\/+/, '');
    const localSaved = path.resolve(process.cwd(), rel);
    if (fs.existsSync(localSaved) && fs.statSync(localSaved).size > 512) {
      return {
        audioPath: localSaved,
        savedFileUrl: ttsRes.savedFileUrl,
        engineUsed: ttsRes.engineUsed,
        detail: `Voix générée via ${ttsRes.voiceLabel} (${ttsRes.model}).`,
      };
    }
    if (ttsRes.audioDataUrl.includes(',')) {
      const b64 = ttsRes.audioDataUrl.split(',')[1];
      const buf = Buffer.from(b64, 'base64');
      if (buf.length > 512) {
        const tempVoice = path.join(tempDir, `voice_${Date.now()}.wav`);
        fs.writeFileSync(tempVoice, buf);
        return {
          audioPath: tempVoice,
          savedFileUrl: ttsRes.savedFileUrl,
          engineUsed: ttsRes.engineUsed,
          detail: `Voix générée via ${ttsRes.voiceLabel}.`,
        };
      }
    }
  } catch {
    // Voiceover optional fallback failed; keep video rendering cleanly
  }

  return null;
}

/**
 * Real-time health check for all branches of the Video Generator pipeline.
 */
export async function getVideoPipelineHealth(): Promise<{
  ok: boolean;
  ffmpeg: { available: boolean; version: string };
  ffprobe: { available: boolean; version: string };
  comfyui: { url: string; online: boolean; version?: string };
  pexels: { configured: boolean };
  elevenlabs: { configured: boolean };
  exportsDir: { path: string; exists: boolean; mp4Count: number };
  audioDir: { path: string; exists: boolean; fileCount: number };
  localMedia: {
    scannedDirs: Array<{ dir: string; exists: boolean; fileCount: number }>;
    totalVideos: number;
    totalImages: number;
  };
}> {
  const ffmpegBin = getFfmpegBinary();
  const ffprobeBin = getFfprobeBinary();

  let ffmpegAvailable = false;
  let ffmpegVersion = '';
  try {
    const out = await execFileAsync(ffmpegBin, ['-version'], { timeout: 4000 });
    ffmpegAvailable = true;
    ffmpegVersion = (out.stdout.split('\n')[0] || '').trim();
  } catch {
    ffmpegAvailable = false;
  }

  let ffprobeAvailable = false;
  let ffprobeVersion = '';
  try {
    const out = await execFileAsync(ffprobeBin, ['-version'], { timeout: 4000 });
    ffprobeAvailable = true;
    ffprobeVersion = (out.stdout.split('\n')[0] || '').trim();
  } catch {
    ffprobeAvailable = false;
  }

  const comfyUrl = validateSafeComfyUrl();
  const comfyStatus = await checkComfyUiStatus(comfyUrl);
  const localScan = scanLocalVideoCandidates();

  const exportsPath = path.join(process.cwd(), 'studio-workspace', '06_exports');
  const audioPath = path.join(process.cwd(), 'studio-workspace', '05_audio');
  fs.mkdirSync(exportsPath, { recursive: true });
  fs.mkdirSync(audioPath, { recursive: true });

  const mp4Count = fs.readdirSync(exportsPath).filter((f) => f.toLowerCase().endsWith('.mp4')).length;
  const audioFileCount = fs.readdirSync(audioPath).filter((f) => !f.startsWith('.')).length;

  return {
    ok: ffmpegAvailable && ffprobeAvailable,
    ffmpeg: { available: ffmpegAvailable, version: ffmpegVersion },
    ffprobe: { available: ffprobeAvailable, version: ffprobeVersion },
    comfyui: { url: comfyUrl, online: comfyStatus.online, version: comfyStatus.version },
    pexels: { configured: Boolean(process.env.PEXELS_API_KEY?.trim()) },
    elevenlabs: { configured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()) },
    exportsDir: { path: exportsPath, exists: fs.existsSync(exportsPath), mp4Count },
    audioDir: { path: audioPath, exists: fs.existsSync(audioPath), fileCount: audioFileCount },
    localMedia: {
      scannedDirs: localScan.scannedDirs,
      totalVideos: localScan.videoFiles.length,
      totalImages: localScan.imageFiles.length,
    },
  };
}

interface PreparedSceneClip {
  path: string;
  trimStartSec: number;
  sourceKind: 'comfyui' | 'pexels' | 'local' | 'image_motion' | 'video_remix' | 'ffmpeg_fallback';
  label: string;
}

/**
 * Runs the FFmpeg multi-clip assembly graph for 5 timeline scenes with smooth `xfade`
 * transitions, optional burned-in TikTok/Reels safe-zone ASS captions, audio mixing
 * (`apad` + exact duration trim), and universal browser/mobile H.264/AAC encoding.
 */
async function executeFiveSceneFfmpegAssembly(params: {
  sceneClips: PreparedSceneClip[];
  timeline: FiveSceneTimeline;
  width: number;
  height: number;
  durationSec: number;
  exportQuality: VideoQualityOption;
  assPath: string | null;
  voiceAudioPath: string | null;
  musicAudioPath: string | null;
  finalMp4Path: string;
}): Promise<{ captionsApplied: boolean }> {
  const {
    sceneClips,
    timeline,
    width,
    height,
    durationSec,
    exportQuality,
    assPath,
    voiceAudioPath,
    musicAudioPath,
    finalMp4Path,
  } = params;

  const ffmpegBin = getFfmpegBinary();
  const h264Level = exportQuality === '4k' ? '5.1' : '4.1';

  const runOnce = async (withAss: boolean): Promise<void> => {
    const args: string[] = ['-y'];

    // Video inputs 0..(N-1)
    for (let i = 0; i < sceneClips.length; i++) {
      const clip = sceneClips[i];
      if (clip.trimStartSec > 0.05) {
        args.push('-ss', clip.trimStartSec.toFixed(2), '-i', clip.path);
      } else {
        args.push('-stream_loop', '-1', '-i', clip.path);
      }
    }

    const filterParts: string[] = [];
    for (let i = 0; i < sceneClips.length; i++) {
      const clip = sceneClips[i];
      const clipDur = timeline.clipDurations[i] ?? Math.max(1.5, durationSec / sceneClips.length);
      const padStep = clip.trimStartSec > 0.05 ? `tpad=stop_mode=clone:stop_duration=${clipDur.toFixed(3)},` : '';
      filterParts.push(
        `[${i}:v]${padStep}trim=duration=${clipDur.toFixed(3)},setpts=PTS-STARTPTS,scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=24,settb=1/24,format=yuv420p[v${i}]`
      );
    }

    let currentVideoLabel = 'v0';
    if (sceneClips.length > 1) {
      for (let i = 1; i < sceneClips.length; i++) {
        const outLabel = i === sceneClips.length - 1 ? 'vmerged' : `vx${i}`;
        const transName = timeline.transitions[(i - 1) % timeline.transitions.length] || 'fade';
        const offset = Math.max(0.25, timeline.xfadeOffsets[i - 1] ?? i * 2).toFixed(3);
        filterParts.push(
          `[${currentVideoLabel}][v${i}]xfade=transition=${transName}:duration=${timeline.transitionSec.toFixed(2)}:offset=${offset}[${outLabel}]`
        );
        currentVideoLabel = outLabel;
      }
    }

    if (withAss && assPath && fs.existsSync(assPath)) {
      const escapedAss = escapeFfmpegFilterPath(assPath);
      filterParts.push(`[${currentVideoLabel}]ass='${escapedAss}',format=yuv420p[vout]`);
    } else {
      filterParts.push(`[${currentVideoLabel}]format=yuv420p[vout]`);
    }

    const audioBaseIdx = sceneClips.length;
    let audioMapLabel = '';

    if (voiceAudioPath && musicAudioPath) {
      args.push('-i', voiceAudioPath, '-i', musicAudioPath);
      filterParts.push(
        `[${audioBaseIdx}:a]aresample=44100,volume=1.0,apad[va]`,
        `[${audioBaseIdx + 1}:a]aresample=44100,volume=0.32,apad[ma]`,
        `[va][ma]amix=inputs=2:duration=first:dropout_transition=2,atrim=0:${durationSec},asetpts=PTS-STARTPTS[aout]`
      );
      audioMapLabel = '[aout]';
    } else if (voiceAudioPath) {
      args.push('-i', voiceAudioPath);
      filterParts.push(
        `[${audioBaseIdx}:a]aresample=44100,volume=1.0,apad,atrim=0:${durationSec},asetpts=PTS-STARTPTS[aout]`
      );
      audioMapLabel = '[aout]';
    } else if (musicAudioPath) {
      args.push('-i', musicAudioPath);
      filterParts.push(
        `[${audioBaseIdx}:a]aresample=44100,apad,atrim=0:${durationSec},asetpts=PTS-STARTPTS[aout]`
      );
      audioMapLabel = '[aout]';
    } else {
      args.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
      filterParts.push(
        `[${audioBaseIdx}:a]atrim=0:${durationSec},asetpts=PTS-STARTPTS[aout]`
      );
      audioMapLabel = '[aout]';
    }

    args.push(
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[vout]',
      '-map',
      audioMapLabel,
      '-t',
      String(durationSec),
      '-c:v',
      'libx264',
      '-profile:v',
      'high',
      '-level',
      h264Level,
      '-preset',
      exportQuality === '4k' ? 'ultrafast' : 'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '44100',
      '-movflags',
      '+faststart',
      finalMp4Path
    );

    await execFileAsync(ffmpegBin, args, { timeout: 150000 });
  };

  if (assPath && fs.existsSync(assPath)) {
    try {
      await runOnce(true);
      return { captionsApplied: true };
    } catch {
      // If libass fails on an edge build/font environment, re-run cleanly without crashing
      if (fs.existsSync(finalMp4Path)) {
        try {
          fs.unlinkSync(finalMp4Path);
        } catch {
          // ignore
        }
      }
      await runOnce(false);
      return { captionsApplied: false };
    }
  }

  await runOnce(false);
  return { captionsApplied: false };
}

/**
 * GUARANTEED NON-EMPTY REAL VIDEO GENERATOR PIPELINE
 * Indestructible 5-Scene Fallback Cascade:
 *  Step A (5 Distinct Visual Clips):
 *    Mode-specific (Image -> 5 Ken Burns motion clips / Video -> 5 timestamp remix cuts)
 *    1) ComfyUI Local (<1.5s check on http://127.0.0.1:8188)
 *    2) Local Media (E:\MARKETING-MASTER\modules\video-ai-repos + studio-workspace)
 *    3) Pexels HD Multi-Clip Download (distinct clip per scene)
 *    4) Guaranteed FFmpeg Multi-Scene Studio Procedural Fallback (5 distinct scenes)
 *  Step B (Audio): ElevenLabs / AI Studio TTS + Music Bed mixed with apad + exact -t durationSec
 *  Step C (Assembly): 5-scene xfade transitions + centered TikTok/Reels safe-zone captions + universal H.264/AAC MP4
 *  Step D (FFprobe Guard): Strictly > 10 KB + valid video stream + duration > 0, with automatic 1x pure-FFmpeg rescue retry.
 */
export async function runGuaranteedVideoPipeline(req: VideoPipelineRequest): Promise<VideoPipelineResult> {
  const prompt = String(req.prompt || '').trim();
  if (!prompt) {
    throw new Error('Un prompt, une idée de scène ou un script est requis pour générer la vidéo.');
  }

  const inputMode: VideoInputMode =
    req.inputMode === 'image' || req.inputMode === 'video' ? req.inputMode : 'idea';
  const { format, exportQuality, width, height } = normalizeVideoFormatAndResolution(req.format, req.exportQuality);
  const durationSec = Math.max(3, Math.min(45, Math.round(Number(req.durationSec) || 8)));
  const requestedEngine = String(req.engine || 'auto').toLowerCase() as VideoEngineOption;
  const outputFolder: '02_videos' | '06_exports' = req.outputFolder === '02_videos' ? '02_videos' : '06_exports';
  const musicMode: MusicModeOption =
    req.musicMode === 'luxury' || req.musicMode === 'energetic' || req.musicMode === 'ambient'
      ? req.musicMode
      : 'none';
  const captionsEnabled = req.captionsEnabled !== false;
  const clipSeedOffset = Math.max(0, Math.round(Number(req.clipSeedOffset) || 0));

  const timeline = computeFiveSceneTimeline(durationSec, clipSeedOffset);

  const searchTerm =
    typeof req.stockQuery === 'string' && req.stockQuery.trim()
      ? req.stockQuery.trim()
      : prompt
          .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 5)
          .join(' ') || 'cinematic studio motion';

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hidern-video-'));
  const fallbackTrace: FallbackTraceEntry[] = [];

  try {
    const sceneClips: PreparedSceneClip[] = [];
    let primarySourceBranch: VideoPipelineResult['sourceBranch'] = 'ffmpeg_fallback';
    let primaryEngineLabel = '';

    const pushClip = (clip: PreparedSceneClip, engineLabelIfFirst: string) => {
      if (sceneClips.length === 0) {
        primarySourceBranch = clip.sourceKind;
        primaryEngineLabel = engineLabelIfFirst;
      }
      if (sceneClips.length < 5) {
        sceneClips.push(clip);
      }
    };

    // Resolve optional explicit sceneSources (e.g. uploaded/AI packshots or workspace videos)
    const explicitResolvedImages: string[] = [];
    const explicitResolvedVideos: string[] = [];
    if (Array.isArray(req.sceneSources) && req.sceneSources.length > 0) {
      const uniqueSources = Array.from(
        new Set(req.sceneSources.map((s) => String(s || '').trim()).filter(Boolean))
      ).slice(0, 6);
      for (const src of uniqueSources) {
        const lower = src.toLowerCase();
        const isVideoLike =
          lower.startsWith('data:video/') || /\.(mp4|webm|mov|mkv)(\?|$)/i.test(lower);
        const resolved = await resolveInputAssetToLocalFile(src, isVideoLike ? 'video' : 'image', tempDir);
        if (!resolved) continue;
        if (isVideoLike) {
          try {
            await verifyMp4Integrity(resolved);
            explicitResolvedVideos.push(resolved);
          } catch {
            // skip invalid video
          }
        } else {
          explicitResolvedImages.push(resolved);
        }
      }
    }

    // ------------------------------------------------------------------
    // SPECIALIZED MODE A: IMAGE -> VIDÉO (Up to 5 distinct Ken Burns motion scenes)
    // ------------------------------------------------------------------
    if (inputMode === 'image') {
      const t0 = Date.now();
      const imagePool: string[] = [];
      if (req.sourceImageUrl) {
        const heroImg = await resolveInputAssetToLocalFile(req.sourceImageUrl, 'image', tempDir);
        if (heroImg) imagePool.push(heroImg);
      }
      for (const img of explicitResolvedImages) {
        if (!imagePool.includes(img)) imagePool.push(img);
      }

      if (imagePool.length > 0) {
        // Generate up to 5 Ken Burns motion clips (using distinct images when available, or distinct camera presets)
        const targetImageScenes = imagePool.length >= 3 ? 5 : Math.min(3, Math.max(1, imagePool.length));
        const motionTasks = Array.from({ length: targetImageScenes }, (_, idx) => {
          const imgPath = imagePool[(idx + clipSeedOffset) % imagePool.length];
          const dest = path.join(tempDir, `img_scene_${idx}.mp4`);
          const dur = Math.max(1.5, timeline.clipDurations[idx] || 3);
          return imageToMotionVideo(imgPath, dest, width, height, dur, idx + clipSeedOffset)
            .then(async () => {
              await verifyMp4Integrity(dest);
              return { dest, idx, imgName: path.basename(imgPath) };
            })
            .catch(() => null);
        });
        const built = (await Promise.all(motionTasks)).filter(
          (x): x is { dest: string; idx: number; imgName: string } => Boolean(x)
        );
        for (const item of built) {
          pushClip(
            {
              path: item.dest,
              trimStartSec: 0,
              sourceKind: 'image_motion',
              label: `Ken Burns #${item.idx + 1} (${item.imgName})`,
            },
            `Image → Vidéo 5 Scènes (Ken Burns + xfade ${format} ${exportQuality})`
          );
        }
        if (built.length > 0) {
          fallbackTrace.push({
            branch: 'image_motion',
            status: 'ok',
            detail: `${built.length} plans Ken Burns animés depuis ${imagePool.length} visuel(s) source.`,
            latencyMs: Date.now() - t0,
          });
        } else {
          fallbackTrace.push({
            branch: 'image_motion',
            status: 'fallback',
            detail: 'Échec animation image source → bascule vers la chaîne multi-clips.',
            latencyMs: Date.now() - t0,
          });
        }
      } else {
        fallbackTrace.push({
          branch: 'image_motion',
          status: 'fallback',
          detail: 'Aucune image source valide fournie → bascule automatique ComfyUI / Local / Pexels.',
          latencyMs: Date.now() - t0,
        });
      }
    }

    // ------------------------------------------------------------------
    // SPECIALIZED MODE B: VIDÉO -> REMIX (5 distinct timestamp cuts across source video)
    // ------------------------------------------------------------------
    if (inputMode === 'video' && req.sourceVideoUrl) {
      const t0 = Date.now();
      const localVid = await resolveInputAssetToLocalFile(req.sourceVideoUrl, 'video', tempDir);
      if (localVid) {
        try {
          const srcCheck = await verifyMp4Integrity(localVid);
          const usableDur = Math.max(0.5, srcCheck.durationSec);
          const cutRatios = [0, 0.2, 0.4, 0.6, 0.78];
          const numRemixCuts = usableDur >= 4 ? 5 : 2;
          for (let i = 0; i < numRemixCuts && sceneClips.length < 5; i++) {
            const rawStart = usableDur * cutRatios[(i + clipSeedOffset) % cutRatios.length];
            const safeStart = Math.max(0, Math.min(Math.max(0, usableDur - 1.2), rawStart));
            pushClip(
              {
                path: localVid,
                trimStartSec: Number(safeStart.toFixed(2)),
                sourceKind: 'video_remix',
                label: `Remix plan ${i + 1} (@${safeStart.toFixed(1)}s)`,
              },
              `Vidéo → Remix 5 Scènes (${srcCheck.width}x${srcCheck.height} → ${format} ${exportQuality})`
            );
          }
          fallbackTrace.push({
            branch: 'video_remix',
            status: 'ok',
            detail: `Vidéo source (${srcCheck.durationSec}s, ${Math.round(srcCheck.sizeBytes / 1024)} Ko) découpée en ${numRemixCuts} plans dynamiques.`,
            latencyMs: Date.now() - t0,
          });
        } catch (err) {
          fallbackTrace.push({
            branch: 'video_remix',
            status: 'fallback',
            detail: `Vidéo source invalide (${err instanceof Error ? err.message : 'erreur'}) → bascule automatique.`,
            latencyMs: Date.now() - t0,
          });
        }
      } else {
        fallbackTrace.push({
          branch: 'video_remix',
          status: 'fallback',
          detail: 'Aucune vidéo source valide fournie → bascule automatique.',
          latencyMs: Date.now() - t0,
        });
      }
    }

    // ------------------------------------------------------------------
    // STEP A.1: ComfyUI Local (< 1.5s check on http://127.0.0.1:8188)
    // ------------------------------------------------------------------
    const comfyUrl = validateSafeComfyUrl(req.comfyUiUrl);
    if (
      sceneClips.length < 5 &&
      (requestedEngine === 'comfyui' || requestedEngine === 'auto' || requestedEngine === 'veo2' || requestedEngine === 'seedance')
    ) {
      const t0 = Date.now();
      const status = await checkComfyUiStatus(comfyUrl);
      if (status.online) {
        const clipUrl = await generateComfyUiClip(prompt, comfyUrl);
        if (clipUrl) {
          try {
            const rawExt = clipUrl.toLowerCase().includes('.png')
              ? '.png'
              : clipUrl.toLowerCase().includes('.jpg') || clipUrl.toLowerCase().includes('.jpeg')
                ? '.jpg'
                : clipUrl.toLowerCase().includes('.webp')
                  ? '.webp'
                  : '.mp4';
            const comfyTemp = path.join(tempDir, `comfy_output${rawExt}`);
            const dl = await downloadVerifiedMedia(clipUrl, comfyTemp, undefined, 20000);

            if (IMAGE_EXTENSIONS.has(rawExt) || dl.contentType.startsWith('image/')) {
              const converted = path.join(tempDir, 'comfy_motion.mp4');
              await imageToMotionVideo(comfyTemp, converted, width, height, timeline.clipDurations[0] || 4, 0);
              await verifyMp4Integrity(converted);
              pushClip(
                { path: converted, trimStartSec: 0, sourceKind: 'comfyui', label: 'ComfyUI Motion' },
                `ComfyUI Local (${comfyUrl}) + FFmpeg 5 Scènes`
              );
            } else {
              await verifyMp4Integrity(comfyTemp);
              pushClip(
                { path: comfyTemp, trimStartSec: 0, sourceKind: 'comfyui', label: 'ComfyUI Video' },
                `ComfyUI Local (${comfyUrl}) + FFmpeg 5 Scènes`
              );
            }

            fallbackTrace.push({
              branch: 'comfyui',
              status: 'ok',
              detail: `Sortie ComfyUI vérifiée (${Math.round(dl.sizeBytes / 1024)} Ko) depuis ${comfyUrl}.`,
              latencyMs: Date.now() - t0,
            });
          } catch (err) {
            fallbackTrace.push({
              branch: 'comfyui',
              status: 'fallback',
              detail: `Sortie ComfyUI invalide (${err instanceof Error ? err.message : 'erreur'}) → bascule automatique.`,
              latencyMs: Date.now() - t0,
            });
          }
        } else {
          fallbackTrace.push({
            branch: 'comfyui',
            status: 'fallback',
            detail: `ComfyUI actif sur ${comfyUrl} mais aucun fichier généré dans le délai → bascule automatique.`,
            latencyMs: Date.now() - t0,
          });
        }
      } else {
        fallbackTrace.push({
          branch: 'comfyui',
          status: 'fallback',
          detail: `ComfyUI hors ligne sur ${comfyUrl} (< 1.5s) → bascule vers Médias Locaux / Pexels.`,
          latencyMs: Date.now() - t0,
        });
      }
    } else if (sceneClips.length < 5) {
      fallbackTrace.push({
        branch: 'comfyui',
        status: 'skipped',
        detail: `Ignoré (mode demandé : ${requestedEngine}).`,
      });
    }

    // Helper for Step A.2: Local Media (explicit sceneSources + E:\MARKETING-MASTER\modules\video-ai-repos + studio-workspace)
    const runLocalMediaBranch = async () => {
      if (sceneClips.length >= 5 || requestedEngine === 'ffmpeg') return;
      const t0 = Date.now();
      const localScan = scanLocalVideoCandidates();
      const hashSeed =
        Math.abs(prompt.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) + clipSeedOffset;

      const videoPool = Array.from(new Set([...explicitResolvedVideos, ...localScan.videoFiles]));
      const imagePool = Array.from(new Set([...explicitResolvedImages, ...localScan.imageFiles]));

      let addedFromLocal = 0;
      const usedPaths = new Set(sceneClips.map((c) => c.path));

      for (let i = 0; i < videoPool.length && sceneClips.length < 5; i++) {
        const candidate = videoPool[(hashSeed + i) % videoPool.length];
        if (usedPaths.has(candidate)) continue;
        try {
          await verifyMp4Integrity(candidate);
          usedPaths.add(candidate);
          pushClip(
            {
              path: candidate,
              trimStartSec: 0,
              sourceKind: 'local',
              label: `Local ${path.basename(candidate)}`,
            },
            `Médias Locaux + FFmpeg 5 Scènes (${format} ${exportQuality})`
          );
          addedFromLocal += 1;
        } catch {
          // skip corrupt local video
        }
      }

      if (sceneClips.length < 5 && imagePool.length > 0) {
        const needed = 5 - sceneClips.length;
        const imgBatch = Array.from({ length: Math.min(needed, imagePool.length) }, (_, idx) => {
          const imgCandidate = imagePool[(hashSeed + idx) % imagePool.length];
          const dest = path.join(tempDir, `local_img_scene_${idx}.mp4`);
          const dur = Math.max(1.5, timeline.clipDurations[sceneClips.length + idx] || 3);
          return imageToMotionVideo(imgCandidate, dest, width, height, dur, idx + clipSeedOffset)
            .then(async () => {
              await verifyMp4Integrity(dest);
              return { dest, imgCandidate };
            })
            .catch(() => null);
        });
        const builtImgs = (await Promise.all(imgBatch)).filter(
          (x): x is { dest: string; imgCandidate: string } => Boolean(x)
        );
        for (const item of builtImgs) {
          pushClip(
            {
              path: item.dest,
              trimStartSec: 0,
              sourceKind: 'local',
              label: `Image Locale (${path.basename(item.imgCandidate)})`,
            },
            `Visuels Locaux Animés + FFmpeg 5 Scènes (${format} ${exportQuality})`
          );
          addedFromLocal += 1;
        }
      }

      if (addedFromLocal > 0) {
        fallbackTrace.push({
          branch: 'local',
          status: 'ok',
          detail: `${addedFromLocal} clip(s) locaux valides chargés (${sceneClips.length}/5 scènes).`,
          latencyMs: Date.now() - t0,
        });
      } else {
        fallbackTrace.push({
          branch: 'local',
          status: 'fallback',
          detail:
            'Aucun média local exploitable dans E:\\MARKETING-MASTER\\modules\\video-ai-repos ou studio-workspace → bascule Pexels HD / FFmpeg.',
          latencyMs: Date.now() - t0,
        });
      }
    };

    // Helper for Step A.3: Pexels Multi-Clip HD Download (1 distinct clip per scene)
    const runPexelsBranch = async () => {
      if (sceneClips.length >= 5 || requestedEngine === 'local' || requestedEngine === 'ffmpeg') {
        if (sceneClips.length < 5) {
          fallbackTrace.push({
            branch: 'pexels',
            status: 'skipped',
            detail: `Ignoré (mode demandé : ${requestedEngine}).`,
          });
        }
        return;
      }
      const t0 = Date.now();
      const needed = 5 - sceneClips.length;
      if (!process.env.PEXELS_API_KEY?.trim()) {
        fallbackTrace.push({
          branch: 'pexels',
          status: 'fallback',
          detail: 'PEXELS_API_KEY non configurée côté serveur → bascule vers FFmpeg Studio Motion.',
          latencyMs: Date.now() - t0,
        });
        return;
      }

      const pexelsClips = await sourceMultipleFromPexels(searchTerm, format, tempDir, needed, clipSeedOffset);
      if (pexelsClips.length > 0) {
        const totalKb = Math.round(pexelsClips.reduce((acc, c) => acc + c.sizeBytes, 0) / 1024);
        for (let i = 0; i < pexelsClips.length && sceneClips.length < 5; i++) {
          pushClip(
            {
              path: pexelsClips[i].localPath,
              trimStartSec: 0,
              sourceKind: 'pexels',
              label: `Pexels HD #${i + 1}`,
            },
            `Pexels HD (${pexelsClips.length} clips) + FFmpeg xfade (${format} ${exportQuality})`
          );
        }
        fallbackTrace.push({
          branch: 'pexels',
          status: 'ok',
          detail: `${pexelsClips.length} clip(s) HD distincts téléchargés & vérifiés (${totalKb} Ko, requête "${searchTerm}").`,
          latencyMs: Date.now() - t0,
        });
      } else {
        fallbackTrace.push({
          branch: 'pexels',
          status: 'fallback',
          detail: `Aucun clip Pexels téléchargeable pour "${searchTerm}" → secours FFmpeg Studio Motion.`,
          latencyMs: Date.now() - t0,
        });
      }
    };

    // Execute Step A.2 & A.3 in requested cascade order:
    // Auto: Local Media -> Pexels Multi-Clip (strict user cascade)
    // Explicit 'pexels': Pexels Multi-Clip -> Local Media
    if (requestedEngine === 'pexels') {
      await runPexelsBranch();
      await runLocalMediaBranch();
    } else {
      await runLocalMediaBranch();
      await runPexelsBranch();
    }

    // ------------------------------------------------------------------
    // STEP A.4: Guaranteed FFmpeg Multi-Scene Procedural Fallback (fills up to 5 distinct scenes)
    // ------------------------------------------------------------------
    if (sceneClips.length < 5) {
      const t0 = Date.now();
      const missingIndices: number[] = [];
      for (let i = sceneClips.length; i < 5; i++) missingIndices.push(i);

      const generatedFallbacks = await Promise.all(
        missingIndices.map(async (sceneIdx) => {
          const dest = path.join(tempDir, `ffmpeg_scene_${sceneIdx}.mp4`);
          const dur = Math.max(1.5, timeline.clipDurations[sceneIdx] || 3);
          await synthesizeProceduralMotionClip(dest, width, height, dur, req.artDirection, sceneIdx + clipSeedOffset);
          await verifyMp4Integrity(dest);
          return { dest, sceneIdx };
        })
      );

      for (const item of generatedFallbacks) {
        pushClip(
          {
            path: item.dest,
            trimStartSec: 0,
            sourceKind: 'ffmpeg_fallback',
            label: `FFmpeg Studio Scene ${item.sceneIdx + 1}`,
          },
          `FFmpeg Studio 5 Scènes (${format} ${exportQuality}${req.artDirection ? ` · ${req.artDirection}` : ''})`
        );
      }

      fallbackTrace.push({
        branch: 'ffmpeg_fallback',
        status: 'ok',
        detail: `${generatedFallbacks.length} séquence(s) animée(s) studio synthétisée(s) via FFmpeg (${sceneClips.length}/5 scènes prêtes).`,
        latencyMs: Date.now() - t0,
      });
    }

    const engineLabel =
      primaryEngineLabel ||
      `FFmpeg Multi-Scènes (${format} ${exportQuality}${req.artDirection ? ` · ${req.artDirection}` : ''})`;

    // ------------------------------------------------------------------
    // STEP B: AUDIO (ElevenLabs Voiceover / AI Studio TTS + Music Bed)
    // ------------------------------------------------------------------
    const voiceRequested = Boolean(req.voiceoverEnabled || (req.voiceText && req.voiceText.trim().length > 0));
    let voiceInfo: VideoPipelineResult['voiceover'] = {
      requested: voiceRequested,
      engineUsed: 'none',
      detail: 'Voix-off désactivée.',
    };
    let voiceAudioPath: string | null = null;
    let voiceDurationSec = 0;

    if (voiceRequested) {
      const t0 = Date.now();
      const voiceScript = (req.voiceText && req.voiceText.trim()) || prompt;
      const generatedVoice = await generateVoiceoverFile(
        voiceScript,
        req.voiceEngine || 'elevenlabs',
        req.elevenLabsVoiceId,
        tempDir
      );
      if (generatedVoice) {
        voiceAudioPath = generatedVoice.audioPath;
        voiceDurationSec = await probeAudioDurationSec(voiceAudioPath);
        voiceInfo = {
          requested: true,
          engineUsed: generatedVoice.engineUsed,
          audioUrl: generatedVoice.savedFileUrl,
          detail: `${generatedVoice.detail}${voiceDurationSec > 0 ? ` (${voiceDurationSec}s synchronisée)` : ''}`,
        };
        fallbackTrace.push({
          branch: 'elevenlabs',
          status: 'ok',
          detail: voiceInfo.detail,
          latencyMs: Date.now() - t0,
        });
      } else {
        voiceInfo = {
          requested: true,
          engineUsed: 'none',
          detail: 'Voix-off indisponible (quota ElevenLabs/TTS) — vidéo assemblée avec piste audio studio.',
        };
        fallbackTrace.push({
          branch: 'elevenlabs',
          status: 'fallback',
          detail: voiceInfo.detail,
          latencyMs: Date.now() - t0,
        });
      }
    }

    let musicAudioPath: string | null = null;
    // If musicMode is active OR voice was requested but failed, ensure a clean studio audio bed exists
    const effectiveMusicMode: MusicModeOption =
      musicMode !== 'none' ? musicMode : voiceRequested && !voiceAudioPath ? 'luxury' : 'none';
    if (effectiveMusicMode !== 'none') {
      const candidateMusic = path.join(tempDir, `music_${effectiveMusicMode}.m4a`);
      try {
        await synthesizeMusicBed(candidateMusic, durationSec, effectiveMusicMode);
        if (fs.existsSync(candidateMusic) && fs.statSync(candidateMusic).size > 512) {
          musicAudioPath = candidateMusic;
        }
      } catch {
        musicAudioPath = null;
      }
    }

    // ------------------------------------------------------------------
    // STEP C: TIKTOK / REELS SAFE-ZONE BURNED-IN CAPTIONS (SYNCED TO SCRIPT & VOICEOVER)
    // ------------------------------------------------------------------
    let assInfo: { assPath: string; cueCount: number } | null = null;
    if (captionsEnabled) {
      assInfo = buildSyncedTikTokAssFile({
        tempDir,
        width,
        height,
        format,
        durationSec,
        timeline,
        prompt,
        voiceText: req.voiceText,
        voiceDurationSec,
        script: req.script,
        sceneCaptions: req.sceneCaptions,
        hookVariationLabel: req.hookVariationLabel,
      });
    }

    // ------------------------------------------------------------------
    // STEP D: FINAL FFMPEG 5-SCENE ASSEMBLY + STRICT > 10 KB FFPROBE GUARD (+ 1x PURE-FFMPEG RESCUE RETRY)
    // ------------------------------------------------------------------
    const assemblyStart = Date.now();
    const outDir = path.join(process.cwd(), 'studio-workspace', outputFolder);
    fs.mkdirSync(outDir, { recursive: true });
    const safePrefix = (req.filenamePrefix || 'hidern_video')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const filename = `${safePrefix}_${Date.now()}.mp4`;
    const finalMp4Path = path.join(outDir, filename);

    let captionsApplied = false;
    let verification: VideoFileVerification;
    let finalSourceBranch = primarySourceBranch;
    let finalEngineLabel = engineLabel;
    let finalScenesCount = sceneClips.length;

    const MIN_FINAL_MP4_BYTES = 10240; // Strictly > 10 KB

    try {
      const assembled = await executeFiveSceneFfmpegAssembly({
        sceneClips,
        timeline,
        width,
        height,
        durationSec,
        exportQuality,
        assPath: assInfo?.assPath || null,
        voiceAudioPath,
        musicAudioPath,
        finalMp4Path,
      });
      captionsApplied = assembled.captionsApplied;

      verification = await verifyMp4Integrity(finalMp4Path, MIN_FINAL_MP4_BYTES);
      if ((voiceAudioPath || musicAudioPath) && !verification.hasAudio) {
        throw new Error('Piste audio demandée absente dans le MP4 final après assemblage FFmpeg.');
      }
    } catch (primaryErr) {
      // Automatic 1x Rescue Retry via Pure FFmpeg Engine (never silent failure, never 0-byte file)
      try {
        if (fs.existsSync(finalMp4Path)) fs.unlinkSync(finalMp4Path);
      } catch {
        // ignore cleanup failure
      }

      fallbackTrace.push({
        branch: 'ffmpeg_assembly',
        status: 'fallback',
        detail: `Premier assemblage rejeté (${primaryErr instanceof Error ? primaryErr.message : 'erreur'}) → relance automatique 1x via moteur secours FFmpeg pur.`,
        latencyMs: Date.now() - assemblyStart,
      });

      const rescueClips: PreparedSceneClip[] = await Promise.all(
        Array.from({ length: 5 }, async (_, sceneIdx) => {
          const dest = path.join(tempDir, `rescue_scene_${sceneIdx}.mp4`);
          const dur = Math.max(1.5, timeline.clipDurations[sceneIdx] || 3);
          await synthesizeProceduralMotionClip(dest, width, height, dur, req.artDirection, sceneIdx + 10);
          await verifyMp4Integrity(dest);
          return {
            path: dest,
            trimStartSec: 0,
            sourceKind: 'ffmpeg_fallback' as const,
            label: `Rescue Scene ${sceneIdx + 1}`,
          };
        })
      );

      try {
        const rescueAssembled = await executeFiveSceneFfmpegAssembly({
          sceneClips: rescueClips,
          timeline,
          width,
          height,
          durationSec,
          exportQuality,
          assPath: assInfo?.assPath || null,
          voiceAudioPath,
          musicAudioPath,
          finalMp4Path,
        });
        captionsApplied = rescueAssembled.captionsApplied;
        verification = await verifyMp4Integrity(finalMp4Path, MIN_FINAL_MP4_BYTES);
        finalSourceBranch = 'ffmpeg_fallback';
        finalEngineLabel = `FFmpeg Secours 5 Scènes (${format} ${exportQuality})`;
        finalScenesCount = rescueClips.length;
      } catch (rescueErr) {
        try {
          if (fs.existsSync(finalMp4Path)) fs.unlinkSync(finalMp4Path);
        } catch {
          // ignore
        }
        throw new Error(
          `Échec assemblage vidéo après relance automatique FFmpeg : ${rescueErr instanceof Error ? rescueErr.message : 'erreur inconnue'}`
        );
      }
    }

    const transitionsApplied = Math.max(0, finalScenesCount - 1);
    fallbackTrace.push({
      branch: 'ffmpeg_assembly',
      status: 'ok',
      detail: `MP4 validé par ffprobe (${finalScenesCount} scènes · ${transitionsApplied} transitions xfade · ${
        captionsApplied && assInfo ? `${assInfo.cueCount} sous-titres safe-zone` : 'sans sous-titres'
      }) : ${verification.width}x${verification.height}, ${verification.durationSec}s, ${Math.round(
        verification.sizeBytes / 1024
      )} Ko (${verification.videoCodec}/${verification.audioCodec || 'no-audio'}).`,
      latencyMs: Date.now() - assemblyStart,
    });

    const videoUrl = `/studio-workspace/${outputFolder}/${filename}`;

    saveTextToWorkspaceFolder(
      outputFolder,
      `${filename}.json`,
      JSON.stringify(
        {
          prompt,
          inputMode,
          stockQuery: searchTerm,
          videoUrl,
          filename,
          format,
          exportQuality,
          durationSec: verification.durationSec,
          engine: finalEngineLabel,
          sourceBranch: finalSourceBranch,
          scenesAssembled: finalScenesCount,
          transitionsApplied,
          captions: {
            applied: captionsApplied,
            count: captionsApplied && assInfo ? assInfo.cueCount : 0,
            style: format === '9:16' ? 'tiktok-reels-safe-zone' : 'studio-centered-safe-zone',
          },
          hookVariationLabel: req.hookVariationLabel,
          verification,
          voiceover: voiceInfo,
          music: { mode: effectiveMusicMode, applied: Boolean(musicAudioPath) },
          fallbackTrace,
          createdAt: new Date().toISOString(),
        },
        null,
        2
      )
    );

    return {
      ok: true,
      videoUrl,
      filename,
      outputFolder,
      engine: finalEngineLabel,
      inputMode,
      sourceBranch: finalSourceBranch,
      prompt,
      durationSec: verification.durationSec,
      format,
      exportQuality,
      verification,
      voiceover: voiceInfo,
      music: { mode: effectiveMusicMode, applied: Boolean(musicAudioPath) },
      scenesAssembled: finalScenesCount,
      transitionsApplied,
      captions: {
        applied: captionsApplied,
        count: captionsApplied && assInfo ? assInfo.cueCount : 0,
        style: format === '9:16' ? 'tiktok-reels-safe-zone' : 'studio-centered-safe-zone',
      },
      hookVariationLabel: req.hookVariationLabel,
      fallbackTrace,
      sceneImages: [],
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup failure
    }
  }
}

const DEFAULT_BATCH_HOOK_VARIATIONS = [
  {
    label: 'Hook Choc · Stop-Scroll',
    prefix: 'lot1_hook_choc',
    openingHook: 'STOP ! Vous perdez du temps sans ça',
    cta: 'Testez-le maintenant',
  },
  {
    label: 'Hook Démo · Résultats Visuels',
    prefix: 'lot2_hook_demo',
    openingHook: 'Regardez la différence en 3 secondes',
    cta: 'Découvrez la démo complète',
  },
  {
    label: 'Hook Preuve · Offre Urgence',
    prefix: 'lot3_hook_urgence',
    openingHook: 'Pourquoi tout le monde en parle déjà',
    cta: 'Profitez de l’offre limitée',
  },
];

/**
 * Batch Video Factory ("Lot 3 MP4") — executes each hook variation sequentially
 * into studio-workspace/06_exports/ with distinct clips, distinct burned-in hooks,
 * and individual ffprobe (> 10 KB) integrity verification.
 */
export async function runGuaranteedVideoBatch(items: VideoPipelineRequest[]): Promise<{
  ok: boolean;
  totalRequested: number;
  succeededCount: number;
  failedCount: number;
  results: Array<
    | { index: number; ok: true; result: VideoPipelineResult }
    | { index: number; ok: false; error: string }
  >;
}> {
  const safeItems = items.slice(0, 10);
  const results: Array<
    | { index: number; ok: true; result: VideoPipelineResult }
    | { index: number; ok: false; error: string }
  > = [];

  for (let i = 0; i < safeItems.length; i++) {
    const variation = DEFAULT_BATCH_HOOK_VARIATIONS[i % DEFAULT_BATCH_HOOK_VARIATIONS.length];
    const item = safeItems[i];
    const mergedScript: VideoSceneScriptInput = item.script
      ? {
          ...item.script,
          hookTitle: item.script.hookTitle || variation.openingHook,
          ctaHeading: item.script.ctaHeading || variation.cta,
        }
      : {
          hookTitle: variation.openingHook,
          hookSubtitle: item.prompt.slice(0, 56),
          showcaseHeading: 'Qualité Studio & Finition Premium',
          benefitsHeading: 'Résultats concrets dès le 1er jour',
          benefits: ['Rapide & efficace', 'Qualité vérifiée'],
          offerBadge: variation.label,
          ctaHeading: variation.cta,
        };

    try {
      const res = await runGuaranteedVideoPipeline({
        ...item,
        outputFolder: '06_exports',
        filenamePrefix: item.filenamePrefix || variation.prefix,
        hookVariationLabel: item.hookVariationLabel || variation.label,
        clipSeedOffset: typeof item.clipSeedOffset === 'number' ? item.clipSeedOffset : i * 5,
        script: mergedScript,
        captionsEnabled: item.captionsEnabled !== false,
      });
      results.push({ index: i + 1, ok: true, result: res });
    } catch (err) {
      results.push({
        index: i + 1,
        ok: false,
        error: err instanceof Error ? err.message : 'Échec génération vidéo',
      });
    }
  }

  const succeededCount = results.filter((r) => r.ok).length;
  const failedCount = results.length - succeededCount;
  return {
    ok: succeededCount > 0 && failedCount === 0,
    totalRequested: safeItems.length,
    succeededCount,
    failedCount,
    results,
  };
}
