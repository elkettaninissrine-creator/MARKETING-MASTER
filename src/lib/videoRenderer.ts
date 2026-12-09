import {
  AD_THEMES,
  getRenderDimensions,
  getSceneSegments,
  getTotalDuration,
} from '../data/presets';
import {
  AdFormat,
  AdPacing,
  AdScriptCopy,
  AdTheme,
  AdThemeId,
  MediaVariant,
  ProductBrief,
} from '../types/campaign';

export interface RenderState {
  time: number;
  format: AdFormat;
  pacing: AdPacing;
  customDurationSec?: number;
  exportQuality?: '720p' | '1080p' | '4k';
  themeId: AdThemeId;
  brief: ProductBrief;
  script: AdScriptCopy;
  variants: MediaVariant[];
  heroVariant: MediaVariant | null;
  videoEl: HTMLVideoElement | null;
  logoImg: HTMLImageElement | null;
  images: Record<string, HTMLImageElement>;
  showSafeZones: boolean;
}

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp(t);
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function pickFont(text: string, size: number, weight: number, displayLatin = false): string {
  if (isArabicText(text)) {
    return `${weight} ${Math.round(size)}px "Cairo", "Plus Jakarta Sans", sans-serif`;
  }
  if (displayLatin) {
    return `${weight} ${Math.round(size)}px "Cormorant Garamond", Georgia, serif`;
  }
  return `${weight} ${Math.round(size)}px "Plus Jakarta Sans", sans-serif`;
}

function joinParts(parts: Array<string | undefined | null>, sep = '  ·  '): string {
  return parts
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(sep);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  offsetXRatio = 0.5,
  offsetYRatio = 0.5
) {
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!sw || !sh) return;

  const targetRatio = dw / dh;
  const sourceRatio = sw / sh;

  let cropW = sw;
  let cropH = sh;

  if (sourceRatio > targetRatio) {
    cropW = sh * targetRatio;
  } else {
    cropH = sw / targetRatio;
  }

  cropW /= zoom;
  cropH /= zoom;

  const sx = clamp((sw - cropW) * offsetXRatio, 0, Math.max(0, sw - cropW));
  const sy = clamp((sh - cropH) * offsetYRatio, 0, Math.max(0, sh - cropH));

  ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length <= 1) return [text];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawAmbientBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: AdTheme,
  pulseT = 0
) {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * (0.5 + Math.sin(pulseT * 0.7) * 0.08);
  const cy = h * (0.45 + Math.cos(pulseT * 0.5) * 0.05);
  const glow = ctx.createRadialGradient(cx, cy, w * 0.05, cx, cy, Math.max(w, h) * 0.65);
  glow.addColorStop(0, theme.accentSoft);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
}

function drawBrandHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scale: number,
  theme: AdTheme,
  brief: ProductBrief,
  logoImg: HTMLImageElement | null,
  opacity = 1,
  onMediaDarkOverlay = false
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  const topPad = h * 0.044;
  const fg = onMediaDarkOverlay ? '#FFFFFF' : theme.textPrimary;
  const subFg = onMediaDarkOverlay ? '#E7C796' : theme.gold;

  if (logoImg && logoImg.naturalWidth > 0) {
    const maxLogoH = 38 * scale;
    const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
    const lw = Math.min(200 * scale, maxLogoH * ratio);
    const lh = lw / ratio;
    ctx.drawImage(logoImg, w / 2 - lw / 2, topPad, lw, lh);

    if (brief.cityOrZone.trim()) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = subFg;
      ctx.font = pickFont(brief.cityOrZone, 13 * scale, 600);
      ctx.fillText(brief.cityOrZone, w / 2, topPad + lh + 16 * scale);
    }
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.round(28 * scale)}px "Cormorant Garamond", Georgia, serif`;
    const brandText = (brief.brandName.trim() || 'VOTRE MARQUE').toUpperCase();
    ctx.fillText(brandText, w / 2, topPad + 14 * scale);

    const titleW = ctx.measureText(brandText).width;
    const lineW = Math.min(68 * scale, (w - titleW) / 2 - 42 * scale);
    if (lineW > 12) {
      ctx.strokeStyle = subFg;
      ctx.globalAlpha = opacity * 0.55;
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(w / 2 - titleW / 2 - 16 * scale - lineW, topPad + 14 * scale);
      ctx.lineTo(w / 2 - titleW / 2 - 16 * scale, topPad + 14 * scale);
      ctx.moveTo(w / 2 + titleW / 2 + 16 * scale, topPad + 14 * scale);
      ctx.lineTo(w / 2 + titleW / 2 + 16 * scale + lineW, topPad + 14 * scale);
      ctx.stroke();
    }

    if (brief.cityOrZone.trim()) {
      ctx.globalAlpha = opacity * 0.88;
      ctx.fillStyle = subFg;
      ctx.font = pickFont(brief.cityOrZone, 13.5 * scale, 600);
      ctx.fillText(brief.cityOrZone, w / 2, topPad + 39 * scale);
    }
  }

  ctx.restore();
}

function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  format: AdFormat
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;

  if (format === '9:16') {
    // TikTok / Reels / Shorts safe content area
    const topSafe = h * 0.11;
    const botSafe = h * 0.18;
    const rightSafe = w * 0.14;
    const leftSafe = w * 0.05;
    ctx.strokeRect(leftSafe, topSafe, w - leftSafe - rightSafe, h - topSafe - botSafe);

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(225, 29, 100, 0.16)';
    ctx.fillRect(w - rightSafe, h * 0.42, rightSafe, h * 0.38);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ZONE SÛRE REELS / TIKTOK / SHORTS', leftSafe + 8, topSafe + 16);
  } else {
    const pad = Math.min(w, h) * 0.06;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`MARGE DE SÉCURITÉ ${format}`, pad + 8, pad + 16);
  }

  ctx.restore();
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  theme: AdTheme
) {
  ctx.save();
  const barH = Math.max(4, h * 0.005);
  ctx.fillStyle = theme.isLight ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.15)';
  ctx.fillRect(0, h - barH, w, barH);

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, theme.accent);
  grad.addColorStop(1, theme.gold);
  ctx.fillStyle = grad;
  ctx.fillRect(0, h - barH, w * clamp(progress), barH);
  ctx.restore();
}

export function renderAdFrame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const {
    time,
    format,
    pacing,
    customDurationSec,
    exportQuality,
    themeId,
    brief,
    script,
    variants,
    heroVariant,
    videoEl,
    logoImg,
    images,
    showSafeZones,
  } = state;

  const { width: w, height: h } = getRenderDimensions(format, exportQuality || '1080p');
  const theme = AD_THEMES[themeId];
  const isVertical = format === '9:16';
  const isWide = format === '16:9';
  const isSquare = format === '1:1';
  const scale = isWide ? h / 720 : w / 720;

  const segments = getSceneSegments(pacing, customDurationSec);
  const [sHook, sShowcase, sBenefits, sOffer, sCta] = segments;
  const totalDuration = getTotalDuration(pacing, customDurationSec);

  ctx.save();
  drawAmbientBackdrop(ctx, w, h, theme, time);

  const heroImg = heroVariant ? images[heroVariant.id] : null;
  const hasVideo = Boolean(videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0);

  // =========================================================================
  // SCENE 1: HOOK & TRANSFORMATION / PRODUCT REVEAL
  // =========================================================================
  if (time < sHook.end) {
    const localT = (time - sHook.start) / (sHook.end - sHook.start);
    const fadeOut = time > sHook.end - 0.3 ? 1 - (time - (sHook.end - 0.3)) / 0.3 : 1;

    ctx.save();
    ctx.globalAlpha = clamp(fadeOut);

    if (isWide) {
      // Widescreen 16:9 editorial split: Media left, Kinetic Copy right
      const mediaW = w * 0.48;
      const mediaX = 44 * scale;
      const mediaY = 44 * scale;
      const mediaH = h - 88 * scale;

      ctx.save();
      drawRoundedRect(ctx, mediaX, mediaY, mediaW, mediaH, 14 * scale);
      ctx.clip();
      if (hasVideo && videoEl) {
        drawImageCover(ctx, videoEl, mediaX, mediaY, mediaW, mediaH, 1.12 + localT * 0.05, 0.5, 0.72);
        const topMask = ctx.createLinearGradient(0, mediaY, 0, mediaY + mediaH * 0.28);
        topMask.addColorStop(0, '#070507F0');
        topMask.addColorStop(1, 'rgba(7,5,7,0)');
        ctx.fillStyle = topMask;
        ctx.fillRect(mediaX, mediaY, mediaW, mediaH * 0.28);
      } else if (heroImg) {
        drawImageCover(ctx, heroImg, mediaX, mediaY, mediaW, mediaH, 1.04 + localT * 0.06, 0.5, 0.45);
      } else {
        ctx.fillStyle = theme.surface;
        ctx.fillRect(mediaX, mediaY, mediaW, mediaH);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.gold;
        ctx.font = `700 ${Math.round(52 * scale)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(brief.keySpec || brief.brandName, mediaX + mediaW / 2, mediaY + mediaH / 2);
      }
      ctx.restore();

      // Right side copy block
      const rightX = mediaX + mediaW + 48 * scale;
      const rightW = w - rightX - 48 * scale;
      const centerX = rightX + rightW / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.gold;
      ctx.font = `700 ${Math.round(24 * scale)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText((brief.brandName.trim() || 'VOTRE MARQUE').toUpperCase(), centerX, h * 0.16);

      // Spec + Price ribbon (only if populated)
      const badgeText = joinParts([brief.keySpec, brief.heroPrice]);
      if (badgeText) {
        ctx.font = `700 ${Math.round(18 * scale)}px "Plus Jakarta Sans", sans-serif`;
        const bw = Math.min(rightW, ctx.measureText(badgeText).width + 38 * scale);
        drawRoundedRect(ctx, centerX - bw / 2, h * 0.24, bw, 40 * scale, 5 * scale);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeText, centerX, h * 0.24 + 21 * scale);
      }

      // Headline
      const headText = script.hookTitle.trim() || 'Studio vierge prêt à créer';
      const subText =
        script.hookSubtitle.trim() ||
        (!hasVideo && !heroImg
          ? 'Ajoutez une vidéo, des images ou générez un script IA gratuit'
          : '');
      const headEase = easeOutCubic((time - 0.25) / 0.6);
      ctx.globalAlpha = clamp(headEase) * fadeOut;
      ctx.fillStyle = theme.textPrimary;
      const titleSize = 42 * scale;
      ctx.font = pickFont(headText, titleSize, 800, true);
      const lines = wrapText(ctx, headText, rightW);
      const lh = titleSize * 1.24;
      const startY = h * 0.52 - ((lines.length - 1) * lh) / 2;
      lines.forEach((line, i) => {
        ctx.fillText(line, centerX, startY + i * lh + (1 - headEase) * 20 * scale);
      });

      // Subtitle
      if (subText) {
        const subEase = easeOutCubic((time - 0.55) / 0.6);
        ctx.globalAlpha = clamp(subEase) * fadeOut;
        ctx.fillStyle = theme.textMuted;
        ctx.font = pickFont(subText, 20 * scale, 600);
        const subLines = wrapText(ctx, subText, rightW);
        subLines.forEach((l, i) => {
          ctx.fillText(l, centerX, startY + lines.length * lh + 24 * scale + i * 28 * scale);
        });
      }
    } else {
      // Portrait / Square full-bleed kinetic canvas
      const hasAnyVisual = hasVideo || Boolean(heroImg);
      const videoZoom = 1.12 + localT * 0.06;

      if (hasVideo && videoEl) {
        if (isVertical) {
          drawImageCover(ctx, videoEl, 0, h * 0.135, w, h * 0.72, videoZoom, 0.5, 0.72);
        } else {
          drawImageCover(ctx, videoEl, 0, 0, w, h, videoZoom + 0.04, 0.5, 0.72);
        }
      } else if (heroImg) {
        drawImageCover(ctx, heroImg, 0, 0, w, h, 1.04 + localT * 0.07, 0.5, 0.45);
      }

      if (hasAnyVisual) {
        const scrimColor = '#070507';
        const topScrim = ctx.createLinearGradient(0, 0, 0, h * (isVertical ? 0.34 : 0.35));
        topScrim.addColorStop(0, scrimColor);
        topScrim.addColorStop(0.68, `${scrimColor}F4`);
        topScrim.addColorStop(0.88, `${scrimColor}88`);
        topScrim.addColorStop(1, 'rgba(7,5,7,0)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, w, h * 0.36);

        const botScrim = ctx.createLinearGradient(0, h * 0.54, 0, h);
        botScrim.addColorStop(0, 'rgba(7,5,7,0)');
        botScrim.addColorStop(0.42, 'rgba(7,5,7,0.80)');
        botScrim.addColorStop(0.76, `${scrimColor}F4`);
        botScrim.addColorStop(1, scrimColor);
        ctx.fillStyle = botScrim;
        ctx.fillRect(0, h * 0.54, w, h * 0.46);
      }

      drawBrandHeader(ctx, w, h, scale, theme, brief, logoImg, easeOutCubic(time / 0.45), hasAnyVisual);

      // Key spec + hero price callout (only when populated)
      const badgeText = joinParts([brief.keySpec, brief.heroPrice]);
      if (badgeText) {
        const badgeReveal = easeOutBack((time - 0.18) / 0.48);
        ctx.save();
        ctx.globalAlpha = clamp(badgeReveal) * fadeOut;
        const badgeY = h * (isVertical ? 0.165 : 0.195);
        ctx.font = `700 ${Math.round(20 * scale)}px "Plus Jakarta Sans", sans-serif`;
        const bw = Math.min(w * 0.86, ctx.measureText(badgeText).width + 44 * scale);
        const bh = 42 * scale;
        drawRoundedRect(ctx, w / 2 - bw / 2, badgeY - bh / 2, bw, bh, 5 * scale);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, w / 2, badgeY + 1 * scale);
        ctx.restore();
      }

      // Main Hook Headline
      const headText =
        script.hookTitle.trim() ||
        (hasAnyVisual ? '' : 'Studio vierge prêt à créer');
      const subText =
        script.hookSubtitle.trim() ||
        (hasAnyVisual ? '' : 'Ajoutez une vidéo, des images ou générez un script IA gratuit');
      const headlineEase = easeOutCubic((time - 0.35) / 0.6);
      const subEase = easeOutCubic((time - 0.7) / 0.6);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const titleSize = (isVertical ? 46 : 42) * scale;
      ctx.font = pickFont(headText, titleSize, 800, true);
      const lines = headText ? wrapText(ctx, headText, w * 0.84) : [];
      const lineHeight = titleSize * 1.24;
      const blockStartY =
        h * (hasAnyVisual ? (isVertical ? 0.74 : isSquare ? 0.73 : 0.74) : 0.50) -
        ((Math.max(1, lines.length) - 1) * lineHeight) / 2;

      if (lines.length > 0) {
        ctx.globalAlpha = clamp(headlineEase) * fadeOut;
        ctx.fillStyle = hasAnyVisual ? '#FFFFFF' : theme.textPrimary;
        if (hasAnyVisual) {
          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = 16 * scale;
        }
        lines.forEach((line, idx) => {
          ctx.fillText(line, w / 2, blockStartY + idx * lineHeight + (1 - headlineEase) * 24 * scale);
        });
        ctx.shadowBlur = 0;
      }

      if (subText) {
        ctx.globalAlpha = clamp(subEase) * fadeOut;
        ctx.fillStyle = hasAnyVisual ? '#E7C796' : theme.gold;
        ctx.font = pickFont(subText, (isVertical ? 22 : 20) * scale, 600);
        const subY = blockStartY + lines.length * lineHeight + 16 * scale;
        const subLines = wrapText(ctx, subText, w * 0.84);
        subLines.forEach((sl, idx) => {
          ctx.fillText(sl, w / 2, subY + idx * 28 * scale + (1 - subEase) * 16 * scale);
        });
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 2: VARIANTS / PRODUCT GALLERY MONTAGE
  // =========================================================================
  else if (time >= sShowcase.start && time < sShowcase.end) {
    const activeVariants = variants.filter((v) => v.included);
    const sceneDur = sShowcase.end - sShowcase.start;
    const elapsed = time - sShowcase.start;
    const fadeOut = time > sShowcase.end - 0.3 ? 1 - (time - (sShowcase.end - 0.3)) / 0.3 : 1;

    ctx.save();
    ctx.globalAlpha = clamp(fadeOut);

    if (activeVariants.length > 0) {
      const perItem = sceneDur / activeVariants.length;
      const idx = Math.min(activeVariants.length - 1, Math.floor(elapsed / perItem));
      const itemProgress = (elapsed - idx * perItem) / perItem;
      const current = activeVariants[idx];
      const prev = idx > 0 ? activeVariants[idx - 1] : null;
      const zoom = 1.0 + easeInOutQuad(itemProgress) * 0.055;
      const crossFade = clamp(itemProgress / 0.25);

      if (!theme.isLight) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        const glow = ctx.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.65);
        glow.addColorStop(0, theme.accentSoft);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }

      if (isWide) {
        // Widescreen 16:9 showcase: square image left, variant title + swatch rail right
        const imgSize = h * 0.78;
        const imgX = 56 * scale;
        const imgY = (h - imgSize) / 2;

        ctx.save();
        drawRoundedRect(ctx, imgX, imgY, imgSize, imgSize, 12 * scale);
        ctx.clip();
        if (prev && itemProgress < 0.28 && images[prev.id]) {
          ctx.globalAlpha = (1 - crossFade) * fadeOut;
          drawImageCover(ctx, images[prev.id], imgX, imgY, imgSize, imgSize, 1.05, 0.5, 0.5);
        }
        if (images[current.id]) {
          ctx.globalAlpha = crossFade * fadeOut;
          drawImageCover(ctx, images[current.id], imgX, imgY, imgSize, imgSize, zoom, 0.5, 0.48);
        }
        ctx.restore();

        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1.2 * scale;
        drawRoundedRect(ctx, imgX, imgY, imgSize, imgSize, 12 * scale);
        ctx.stroke();

        const rx = imgX + imgSize + 48 * scale;
        const rw = w - rx - 48 * scale;
        const cx = rx + rw / 2;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.gold;
        ctx.font = `700 ${Math.round(22 * scale)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(brief.brandName.toUpperCase(), cx, h * 0.20);

        ctx.fillStyle = theme.textPrimary;
        ctx.font = pickFont(script.showcaseHeading, 34 * scale, 800, true);
        wrapText(ctx, script.showcaseHeading, rw).forEach((line, i) => {
          ctx.fillText(line, cx, h * 0.34 + i * 42 * scale);
        });

        ctx.fillStyle = theme.accent;
        ctx.font = pickFont(current.label, 30 * scale, 700);
        ctx.fillText(current.label, cx, h * 0.57);

        if (current.sublabel) {
          ctx.fillStyle = theme.textMuted;
          ctx.font = pickFont(current.sublabel, 20 * scale, 600);
          ctx.fillText(current.sublabel, cx, h * 0.64);
        }

        // Swatch strip
        const dotSize = 14 * scale;
        const dotGap = 12 * scale;
        const stripW = activeVariants.length * dotSize + (activeVariants.length - 1) * dotGap;
        const startX = cx - stripW / 2 + dotSize / 2;
        activeVariants.forEach((v, i) => {
          ctx.beginPath();
          ctx.arc(startX + i * (dotSize + dotGap), h * 0.77, i === idx ? dotSize * 0.65 : dotSize * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = v.swatch;
          ctx.fill();
          ctx.lineWidth = i === idx ? 2.5 * scale : 1 * scale;
          ctx.strokeStyle = i === idx ? theme.accent : theme.cardBorder;
          ctx.stroke();
        });
      } else {
        drawBrandHeader(ctx, w, h, scale, theme, brief, logoImg, fadeOut);

        const imgBoxW = isVertical ? w * 0.90 : isSquare ? w * 0.76 : w * 0.84;
        const imgBoxH = imgBoxW;
        const imgX = (w - imgBoxW) / 2;
        const imgY = isVertical ? h * 0.215 : isSquare ? h * 0.145 : h * 0.175;

        ctx.save();
        drawRoundedRect(ctx, imgX, imgY, imgBoxW, imgBoxH, 10 * scale);
        ctx.clip();
        if (prev && itemProgress < 0.28 && images[prev.id]) {
          ctx.globalAlpha = (1 - crossFade) * fadeOut;
          drawImageCover(ctx, images[prev.id], imgX, imgY, imgBoxW, imgBoxH, 1.05, 0.5, 0.5);
        }
        if (images[current.id]) {
          ctx.globalAlpha = crossFade * fadeOut;
          drawImageCover(ctx, images[current.id], imgX, imgY, imgBoxW, imgBoxH, zoom, 0.5, 0.48);
        }
        ctx.restore();

        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 1.2 * scale;
        drawRoundedRect(ctx, imgX, imgY, imgBoxW, imgBoxH, 10 * scale);
        ctx.stroke();

        // Heading
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.textPrimary;
        ctx.font = pickFont(script.showcaseHeading, (isVertical ? 32 : 26) * scale, 800, true);
        ctx.fillText(script.showcaseHeading, w / 2, isVertical ? h * 0.155 : h * 0.105);

        // Variant label
        const footerY = isVertical ? h * 0.795 : h * 0.865;
        const pop = easeOutCubic(itemProgress / 0.28);
        ctx.globalAlpha = pop * fadeOut;
        const labelStr = current.sublabel ? `${current.label}  ·  ${current.sublabel}` : current.label;
        ctx.fillStyle = theme.textPrimary;
        ctx.font = pickFont(labelStr, (isVertical ? 26 : 22) * scale, 700);
        ctx.fillText(labelStr, w / 2, footerY + (1 - pop) * 12 * scale);

        ctx.fillStyle = theme.gold;
        ctx.font = pickFont(script.showcaseSubheading, (isVertical ? 19 : 17) * scale, 600);
        ctx.fillText(script.showcaseSubheading, w / 2, footerY + 34 * scale);

        // Swatch strip
        const dotSize = 11 * scale;
        const dotGap = 11 * scale;
        const stripW = activeVariants.length * dotSize + (activeVariants.length - 1) * dotGap;
        const startX = w / 2 - stripW / 2 + dotSize / 2;
        const stripY = footerY + (isVertical ? 72 : 62) * scale;
        activeVariants.forEach((v, i) => {
          ctx.beginPath();
          ctx.arc(startX + i * (dotSize + dotGap), stripY, i === idx ? dotSize * 0.65 : dotSize * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = v.swatch;
          ctx.fill();
          ctx.lineWidth = i === idx ? 2.5 * scale : 1 * scale;
          ctx.strokeStyle = i === idx ? theme.accent : theme.cardBorder;
          ctx.stroke();
        });
      }
    } else {
      // Typographic Showcase Fallback when a new product has no photos uploaded yet
      drawBrandHeader(ctx, w, h, scale, theme, brief, logoImg, fadeOut);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.gold;
      ctx.font = `700 ${Math.round(54 * scale)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(brief.keySpec.trim() || 'GALERIE PRODUIT', w / 2, h * 0.40);

      const fallbackProd = brief.productName.trim() || 'Ajoutez vos images produit';
      ctx.fillStyle = theme.textPrimary;
      ctx.font = pickFont(fallbackProd, 38 * scale, 800, true);
      wrapText(ctx, fallbackProd, w * 0.8).forEach((line, i) => {
        ctx.fillText(line, w / 2, h * 0.52 + i * 46 * scale);
      });

      const fallbackSub =
        script.showcaseSubheading.trim() || 'Cliquez sur + Images pour activer le montage';
      ctx.fillStyle = theme.textMuted;
      ctx.font = pickFont(fallbackSub, 21 * scale, 600);
      wrapText(ctx, fallbackSub, w * 0.8).forEach((line, i) => {
        ctx.fillText(line, w / 2, h * 0.66 + i * 28 * scale);
      });
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 3: 4 KEY BENEFITS & SOCIAL PROOF
  // =========================================================================
  else if (time >= sBenefits.start && time < sBenefits.end) {
    const elapsed = time - sBenefits.start;
    const sceneDur = sBenefits.end - sBenefits.start;
    const fadeOut = time > sBenefits.end - 0.3 ? 1 - (time - (sBenefits.end - 0.3)) / 0.3 : 1;

    ctx.save();
    ctx.globalAlpha = clamp(fadeOut);

    if (heroImg && !theme.isLight) {
      drawImageCover(ctx, heroImg, 0, 0, w, h, 1.06 + (elapsed / sceneDur) * 0.05, 0.25, 0.35);
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, `${theme.bg}EC`);
      scrim.addColorStop(0.5, `${theme.bg}C8`);
      scrim.addColorStop(1, theme.bg);
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
    }

    drawBrandHeader(ctx, w, h, scale, theme, brief, logoImg, fadeOut);

    const anchorEase = easeOutCubic(elapsed / 0.45);
    ctx.save();
    ctx.globalAlpha = anchorEase * fadeOut;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = theme.gold;
    ctx.font = `700 ${Math.round((isWide ? 56 : isVertical ? 76 : 64) * scale)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText(brief.keySpec.trim() || brief.brandName.trim() || 'BÉNÉFICES', w / 2, h * (isWide ? 0.23 : 0.22));

    const benHeading = script.benefitsHeading.trim() || 'Points forts du produit';
    ctx.fillStyle = theme.textPrimary;
    ctx.font = pickFont(benHeading, (isWide ? 32 : 34) * scale, 800, true);
    ctx.fillText(benHeading, w / 2, h * (isWide ? 0.33 : 0.305));
    ctx.restore();

    const populatedBenefits = script.benefits.map((b) => b.trim()).filter(Boolean);
    const activeBenefits =
      populatedBenefits.length > 0
        ? populatedBenefits
        : ['Ajoutez vos bénéfices clés dans l’onglet Script ou API Studio'];
    const rtl = isArabicText(activeBenefits[0] || '');

    if (isWide) {
      // 2x2 grid for widescreen 16:9
      const gridW = w * 0.82;
      const cellW = (gridW - 22 * scale) / 2;
      const cellH = 92 * scale;
      const startX = (w - gridW) / 2;
      const startY = h * 0.44;

      activeBenefits.forEach((benefit, idx) => {
        const itemEase = easeOutCubic((elapsed - (0.18 + idx * 0.16)) / 0.4);
        if (itemEase <= 0.01) return;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + col * (cellW + 22 * scale);
        const y = startY + row * (cellH + 18 * scale) + (1 - itemEase) * 18 * scale;

        ctx.save();
        ctx.globalAlpha = itemEase * fadeOut;
        drawRoundedRect(ctx, x, y, cellW, cellH, 10 * scale);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = idx === 0 ? theme.accent : theme.cardBorder;
        ctx.lineWidth = (idx === 0 ? 1.8 : 1) * scale;
        ctx.stroke();

        const checkX = rtl ? x + cellW - 34 * scale : x + 34 * scale;
        const cy = y + cellH / 2;
        ctx.beginPath();
        ctx.arc(checkX, cy, 17 * scale, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.6 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(checkX - 6 * scale, cy + 1 * scale);
        ctx.lineTo(checkX - 1.5 * scale, cy + 5.5 * scale);
        ctx.lineTo(checkX + 7 * scale, cy - 5 * scale);
        ctx.stroke();

        ctx.fillStyle = theme.textPrimary;
        ctx.font = pickFont(benefit, 22 * scale, 700);
        ctx.textAlign = rtl ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(benefit, rtl ? checkX - 28 * scale : checkX + 28 * scale, cy + 1 * scale);
        ctx.restore();
      });
    } else {
      const listTop = h * (isVertical ? 0.39 : 0.42);
      const rowH = (isVertical ? 94 : 78) * scale;
      const rowGap = (isVertical ? 16 : 14) * scale;
      const cardW = w * 0.84;
      const cardX = (w - cardW) / 2;

      activeBenefits.forEach((benefit, idx) => {
        const itemEase = easeOutCubic((elapsed - (0.2 + idx * 0.18)) / 0.42);
        if (itemEase <= 0.01) return;
        const y = listTop + idx * (rowH + rowGap) + (1 - itemEase) * 20 * scale;

        ctx.save();
        ctx.globalAlpha = itemEase * fadeOut;
        drawRoundedRect(ctx, cardX, y, cardW, rowH, 10 * scale);
        ctx.fillStyle = theme.cardBg;
        ctx.fill();
        ctx.strokeStyle = idx === 0 ? theme.accent : theme.cardBorder;
        ctx.lineWidth = (idx === 0 ? 1.8 : 1) * scale;
        ctx.stroke();

        const checkX = rtl ? cardX + cardW - 36 * scale : cardX + 36 * scale;
        const cy = y + rowH / 2;
        ctx.beginPath();
        ctx.arc(checkX, cy, 18 * scale, 0, Math.PI * 2);
        ctx.fillStyle = theme.accent;
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.8 * scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(checkX - 6.5 * scale, cy + 1 * scale);
        ctx.lineTo(checkX - 1.5 * scale, cy + 5.5 * scale);
        ctx.lineTo(checkX + 7.5 * scale, cy - 5.5 * scale);
        ctx.stroke();

        ctx.fillStyle = theme.textPrimary;
        ctx.font = pickFont(benefit, (isVertical ? 25 : 22) * scale, 700);
        ctx.textAlign = rtl ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(benefit, rtl ? checkX - 30 * scale : checkX + 30 * scale, cy + 1 * scale);
        ctx.restore();
      });
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 4: HERO OFFER & PRICE REVEAL
  // =========================================================================
  else if (time >= sOffer.start && time < sOffer.end) {
    const elapsed = time - sOffer.start;
    const fadeOut = time > sOffer.end - 0.3 ? 1 - (time - (sOffer.end - 0.3)) / 0.3 : 1;

    ctx.save();
    ctx.globalAlpha = clamp(fadeOut);

    if (!theme.isLight && variants.length >= 2) {
      const a = images[variants[0].id];
      const b = images[variants[1].id];
      if (a) {
        ctx.save();
        ctx.globalAlpha = 0.24 * fadeOut;
        drawImageCover(ctx, a, 0, 0, w / 2, h, 1.12, 0.3, 0.4);
        ctx.restore();
      }
      if (b) {
        ctx.save();
        ctx.globalAlpha = 0.24 * fadeOut;
        drawImageCover(ctx, b, w / 2, 0, w / 2, h, 1.12, 0.7, 0.4);
        ctx.restore();
      }
      const spot = ctx.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.8);
      spot.addColorStop(0, theme.accentSoft);
      spot.addColorStop(0.58, `${theme.bg}DD`);
      spot.addColorStop(1, theme.bg);
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);
    }

    drawBrandHeader(ctx, w, h, scale, theme, brief, logoImg, fadeOut);

    const cardEase = easeOutBack(elapsed / 0.55);
    const cardW = isWide ? w * 0.64 : w * 0.86;
    const cardH = isWide ? h * 0.62 : h * (isVertical ? 0.52 : 0.62);
    const cardX = (w - cardW) / 2;
    const cardY = isWide ? h * 0.23 : h * (isVertical ? 0.24 : 0.21);

    ctx.save();
    ctx.translate(w / 2, cardY + cardH / 2);
    const s = 0.92 + cardEase * 0.08;
    ctx.scale(s, s);
    ctx.translate(-w / 2, -(cardY + cardH / 2));

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16 * scale);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = theme.gold;
    ctx.lineWidth = 2 * scale;
    ctx.stroke();

    // Diagonal metallic shimmer
    const sheenPos = ((elapsed / 1.7) % 1.4) - 0.2;
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16 * scale);
    ctx.clip();
    const sheenX = cardX + sheenPos * cardW * 1.4;
    const sheenGrad = ctx.createLinearGradient(sheenX - 80 * scale, cardY, sheenX + 80 * scale, cardY + cardH);
    sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.5, theme.isLight ? 'rgba(155,107,59,0.08)' : 'rgba(231,199,150,0.12)');
    sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const offerBadgeText = script.offerBadge.trim() || 'OFFRE PRINCIPALE';
    ctx.fillStyle = theme.accent;
    ctx.font = pickFont(offerBadgeText, (isVertical ? 24 : 21) * scale, 800);
    ctx.fillText(offerBadgeText, w / 2, cardY + cardH * 0.14);

    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.moveTo(cardX + 48 * scale, cardY + cardH * 0.22);
    ctx.lineTo(cardX + cardW - 48 * scale, cardY + cardH * 0.22);
    ctx.stroke();

    // HERO PRICE
    const priceText = brief.heroPrice.trim() || 'VOTRE PRIX';
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `800 ${Math.round((isVertical ? 102 : isWide ? 84 : 88) * scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(priceText, w / 2, cardY + cardH * 0.42);

    // Accent strip for Hero Offer Label
    const detailText = brief.heroOfferLabel.trim();
    if (detailText) {
      ctx.font = pickFont(detailText, (isVertical ? 28 : 24) * scale, 800);
      const pillW = Math.min(cardW - 44 * scale, ctx.measureText(detailText).width + 52 * scale);
      const pillH = 50 * scale;
      const pillY = cardY + cardH * 0.60;
      drawRoundedRect(ctx, w / 2 - pillW / 2, pillY - pillH / 2, pillW, pillH, 6 * scale);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(detailText, w / 2, pillY + 1 * scale);
    }

    // Secondary Offer Line
    const secondaryLine = joinParts([brief.secondaryOfferLabel, brief.secondaryPrice]);
    if (secondaryLine) {
      const secondEase = easeOutCubic((elapsed - 0.35) / 0.45);
      ctx.save();
      ctx.globalAlpha = secondEase * fadeOut;
      ctx.strokeStyle = theme.cardBorder;
      ctx.beginPath();
      ctx.moveTo(cardX + 64 * scale, cardY + cardH * 0.75);
      ctx.lineTo(cardX + cardW - 64 * scale, cardY + cardH * 0.75);
      ctx.stroke();

      ctx.fillStyle = theme.gold;
      ctx.font = pickFont(secondaryLine, (isVertical ? 25 : 22) * scale, 700);
      ctx.fillText(secondaryLine, w / 2, cardY + cardH * 0.86);
      ctx.restore();
    }

    ctx.restore();

    const offerFooter = joinParts([brief.productName, brief.cityOrZone]);
    if (offerFooter) {
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.textMuted;
      ctx.font = pickFont(offerFooter, 18 * scale, 600);
      ctx.fillText(offerFooter, w / 2, h * (isVertical ? 0.85 : 0.91));
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 5: CTA FINALE (UNIVERSAL CHANNEL)
  // =========================================================================
  else {
    const elapsed = time - sCta.start;
    const enter = easeOutCubic(elapsed / 0.5);

    ctx.save();

    if (heroImg && !theme.isLight) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawImageCover(ctx, heroImg, 0, 0, w, h, 1.08, 0.5, 0.35);
      ctx.restore();
      const grad = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, w * 0.85);
      grad.addColorStop(0, theme.accentSoft);
      grad.addColorStop(0.55, `${theme.bg}E0`);
      grad.addColorStop(1, theme.bg);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const pad = 26 * scale;
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.2 * scale;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 10 * scale);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.globalAlpha = enter;
    if (logoImg && logoImg.naturalWidth > 0) {
      const maxH = 66 * scale;
      const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
      const lw = Math.min(280 * scale, maxH * ratio);
      const lh = lw / ratio;
      ctx.drawImage(logoImg, w / 2 - lw / 2, h * 0.18, lw, lh);
    } else {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = `700 ${Math.round((isVertical ? 72 : 62) * scale)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(
        (brief.brandName.trim() || 'VOTRE MARQUE').toUpperCase(),
        w / 2,
        h * (isVertical ? 0.26 : 0.23) + (1 - enter) * 16 * scale
      );
    }

    if (script.tagline.trim()) {
      ctx.fillStyle = theme.gold;
      ctx.font = pickFont(script.tagline, (isVertical ? 26 : 22) * scale, 600);
      ctx.fillText(script.tagline, w / 2, h * (isVertical ? 0.335 : 0.33));
    }

    const priceAndLabel = brief.heroPrice.trim()
      ? brief.heroOfferLabel.trim()
        ? `${brief.heroPrice.trim()} (${brief.heroOfferLabel.trim()})`
        : brief.heroPrice.trim()
      : brief.heroOfferLabel.trim();
    const summaryLine = joinParts([brief.keySpec, priceAndLabel]);
    if (summaryLine) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = pickFont(summaryLine, (isVertical ? 20 : 18) * scale, 600);
      ctx.fillText(summaryLine, w / 2, h * (isVertical ? 0.41 : 0.425));
    }

    // Dominant CTA Box
    const ctaEase = easeOutBack((elapsed - 0.2) / 0.55);
    const ctaW = isWide ? w * 0.56 : w * 0.78;
    const ctaH = (isVertical ? 142 : 126) * scale;
    const ctaX = (w - ctaW) / 2;
    const ctaY = h * (isVertical ? 0.49 : 0.51);

    ctx.save();
    ctx.globalAlpha = clamp(ctaEase);
    ctx.translate(w / 2, ctaY + ctaH / 2);
    const pulse = 1 + Math.sin(elapsed * 4.5) * 0.015;
    ctx.scale(pulse, pulse);
    ctx.translate(-w / 2, -(ctaY + ctaH / 2));

    drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 12 * scale);
    ctx.fillStyle = theme.accent;
    ctx.fill();

    const ctaHead = script.ctaHeading.trim() || 'VOTRE APPEL À L’ACTION';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = pickFont(ctaHead, (isVertical ? 30 : 26) * scale, 800);
    ctx.fillText(ctaHead, w / 2, ctaY + ctaH * 0.36);

    const ctaContact = brief.contactValue.trim() || 'WhatsApp, lien ou boutique';
    ctx.fillStyle = '#FFF7FA';
    ctx.font = `800 ${Math.round((isVertical ? 28 : 24) * scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(ctaContact, w / 2, ctaY + ctaH * 0.71);
    ctx.restore();

    // Location & Delivery Footer
    const locEase = easeOutCubic((elapsed - 0.45) / 0.45);
    ctx.save();
    ctx.globalAlpha = locEase;
    if (script.ctaSubheading.trim()) {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = pickFont(script.ctaSubheading, (isVertical ? 22 : 19) * scale, 700);
      ctx.fillText(script.ctaSubheading, w / 2, h * (isVertical ? 0.74 : 0.80));
    }

    if (brief.cityOrZone.trim()) {
      ctx.fillStyle = theme.gold;
      ctx.font = pickFont(brief.cityOrZone, 17 * scale, 600);
      ctx.fillText(brief.cityOrZone, w / 2, h * (isVertical ? 0.79 : 0.865));
    }
    ctx.restore();

    ctx.restore();
  }

  drawProgressBar(ctx, w, h, time / totalDuration, theme);

  if (showSafeZones) {
    drawSafeZoneOverlay(ctx, w, h, format);
  }

  ctx.restore();
}
