import React, { useMemo, useState, useRef } from 'react';
import { ExternalLink, Maximize2, Minimize2, Radio, RefreshCw, Search, Sparkles, TrendingDown, TrendingUp, Tv } from 'lucide-react';
import { CryptoBubbleCmcCoin } from '../services/studioApi';

function formatCompactUsd(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '$0';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)} T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)} Md`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)} M`;
  return `$${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function formatCoinPrice(px: number): string {
  if (!Number.isFinite(px)) return '$0';
  if (px >= 1000) return `$${px.toLocaleString('en-US', { maximumFractionDigits: 1 })}`;
  if (px >= 1) return `$${px.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (px >= 0.01) return `$${px.toFixed(4)}`;
  return `$${px.toFixed(7)}`;
}

interface PackedBubble {
  coin: CryptoBubbleCmcCoin;
  x: number;
  y: number;
  r: number;
  pct: number;
}

function packCryptoBubbles(
  coins: CryptoBubbleCmcCoin[],
  timeframe: '1h' | '24h' | '7d',
  sizeBy: 'perf' | 'mcap' | 'vol',
  width = 860,
  height = 440
): PackedBubble[] {
  const subset = coins.slice(0, 26);
  if (subset.length === 0) return [];

  const getPct = (c: CryptoBubbleCmcCoin) =>
    timeframe === '1h' ? c.change1h : timeframe === '7d' ? c.change7d : c.change24h;

  const metrics = subset.map((c) => {
    if (sizeBy === 'mcap') return Math.sqrt(Math.max(1, c.marketCap));
    if (sizeBy === 'vol') return Math.sqrt(Math.max(1, c.volume24h));
    return Math.max(0.5, Math.abs(getPct(c)) + 1.2);
  });
  const minM = Math.min(...metrics);
  const maxM = Math.max(...metrics) || minM + 1;

  const nodes: PackedBubble[] = subset.map((coin, idx) => {
    const pct = getPct(coin);
    const norm = (metrics[idx] - minM) / (maxM - minM || 1);
    const r = Math.round(24 + norm * 38);
    const angle = idx * 2.39996;
    const dist = 28 + Math.sqrt(idx + 1) * 44;
    return {
      coin,
      r,
      pct,
      x: width / 2 + Math.cos(angle) * dist * 1.35,
      y: height / 2 + Math.sin(angle) * dist * 0.85,
    };
  });

  for (let iter = 0; iter < 110; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += (width / 2 - a.x) * 0.028;
      a.y += (height / 2 - a.y) * 0.035;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.r + b.r + 5;
        if (dist < minDist) {
          const overlap = (minDist - dist) * 0.52;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
        }
      }

      a.x = Math.max(a.r + 8, Math.min(width - a.r - 8, a.x));
      a.y = Math.max(a.r + 8, Math.min(height - a.r - 8, a.y));
    }
  }

  return nodes;
}

export const CryptoBubblesBoard: React.FC<{
  coins?: CryptoBubbleCmcCoin[];
  activeSymbol: string;
  sourceLabel: string;
  loading?: boolean;
  onRefresh: () => void;
  onSelectCoin: (coin: CryptoBubbleCmcCoin) => void;
}> = ({ coins = [], activeSymbol, sourceLabel, loading, onRefresh, onSelectCoin }) => {
  const [displayMode, setDisplayMode] = useState<'diffusion' | 'canvas'>('diffusion');
  const [timeframe, setTimeframe] = useState<'1h' | '24h' | '7d'>('24h');
  const [sizeBy, setSizeBy] = useState<'perf' | 'mcap' | 'vol'>('perf');
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const filteredCoins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return coins;
    return coins.filter(
      (c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
  }, [coins, search]);

  const bubbles = useMemo(
    () => packCryptoBubbles(filteredCoins, timeframe, sizeBy, 860, 440),
    [filteredCoins, timeframe, sizeBy]
  );

  const hoveredBubble = useMemo(
    () => bubbles.find((b) => b.coin.id === hoveredId) || null,
    [bubbles, hoveredId]
  );

  const activeBase = activeSymbol.split('/')[0]?.toUpperCase();

  return (
    <div className="space-y-3" ref={containerRef}>
      {/* Mode Switcher & Stream Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#0D0B0E] p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDisplayMode('diffusion')}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              displayMode === 'diffusion'
                ? 'bg-gradient-to-r from-[#E11D64] to-[#C81757] text-white shadow-lg shadow-[#E11D64]/25 ring-1 ring-white/20'
                : 'bg-[#140F12] text-[#A896A0] hover:text-white border border-white/8'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <Tv className="h-3.5 w-3.5" />
            <span>Diffusion Directe (Live Stream)</span>
          </button>

          <button
            type="button"
            onClick={() => setDisplayMode('canvas')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              displayMode === 'canvas'
                ? 'bg-[#E7C796]/20 text-[#E7C796] border border-[#E7C796]/50 shadow-sm'
                : 'bg-[#140F12] text-[#A896A0] hover:text-white border border-white/8'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Rendu 2.5D HEYDERN ({filteredCoins.length || 0})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {displayMode === 'diffusion' ? (
            <>
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
                title="Actualiser la diffusion en direct"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>Actualiser Flux</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
                title="Plein Écran"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                <span>{isFullscreen ? 'Quitter' : 'Plein Écran'}</span>
              </button>

              <a
                href="https://cryptobubbles.net/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#E7C796]/10 px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/20"
              >
                <span>Site Officiel</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </>
          ) : (
            <>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#9B8992] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrer (BTC, SOL...)"
                  className="h-8 w-36 rounded-lg border border-white/10 bg-[#140F12] pl-8 pr-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 text-[#E7C796] ${loading ? 'animate-spin' : ''}`} />
                <span>Maj</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* VIEW 1: LIVE DIRECT STREAM (cryptobubbles.net) */}
      {displayMode === 'diffusion' && (
        <div className="relative rounded-2xl border border-emerald-500/30 bg-[#0A080C] overflow-hidden shadow-2xl">
          {/* Top Live Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#140F12]/90 px-4 py-2 text-xs backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-bold text-white tracking-wide">
                DIFFUSION DIRECTE · FLUX OFFICIEL CRYPTOBUBBLES.NET EN TEMPS RÉEL
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#A896A0]">
              <span className="text-emerald-400 font-mono">100+ Cryptos Physiques Live</span>
              <span>•</span>
              <span className="text-[#E7C796]">Physique Interactive &amp; Audio</span>
            </div>
          </div>

          {/* Authentic Live Stream Iframe */}
          <iframe
            key={iframeKey}
            src="https://cryptobubbles.net/"
            title="Crypto Bubbles Diffusion Directe"
            className="w-full h-[640px] border-0 bg-[#0D0B0E]"
            allow="fullscreen; autoplay; clipboard-write; encrypted-media"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals"
            loading="eager"
          />

          {/* Bottom helper bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-[#0D0B0E] px-4 py-2 text-[11px] text-[#8F7D86]">
            <span>
              💡 <em>Interagissez directement dans la bulle</em> : Cliquez pour zoomer, changer de devises (USD/EUR) ou basculer les performances (1H / 24H / 7J / 1M / 1Y).
            </span>
            <span className="text-[#E7C796] font-mono">Flux Ultra-Basse Latence</span>
          </div>
        </div>
      )}

      {/* VIEW 2: 2.5D CANVAS / SVG INTERNAL ENGINE */}
      {displayMode === 'canvas' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['1h', '24h', '7d'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    timeframe === tf
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#1B1418] text-[#A896A0] border border-white/10 hover:text-white'
                  }`}
                >
                  {tf === '7d' ? 'Semaine (7J)' : tf === '24h' ? 'Jour (24H)' : 'Heure (1H)'}
                </button>
              ))}

              <span className="mx-1 text-white/15">|</span>

              {([
                { id: 'perf', label: 'Taille: Perf %' },
                { id: 'mcap', label: 'Taille: Market Cap' },
                { id: 'vol', label: 'Taille: Volume' },
              ] as const).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSizeBy(mode.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    sizeBy === mode.id
                      ? 'border border-[#E7C796]/60 bg-[#E7C796]/15 text-[#E7C796]'
                      : 'bg-[#0D0B0E] text-[#A896A0] border border-white/10 hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative rounded-xl border border-white/10 bg-[#0D0B0E] overflow-hidden">
            <svg viewBox="0 0 860 440" className="w-full h-auto block select-none">
              <defs>
                <radialGradient id="bubbleGreen" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.46" />
                  <stop offset="65%" stopColor="#059669" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0.80" />
                </radialGradient>
                <radialGradient id="bubbleRed" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#fb7185" stopOpacity="0.46" />
                  <stop offset="65%" stopColor="#e11d64" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#9f1239" stopOpacity="0.84" />
                </radialGradient>
              </defs>

              <rect width="860" height="440" fill="#0D0B0E" />
              <text x="14" y="20" fill="#9B8992" fontSize="10" fontFamily="monospace">
                CRYPTO BUBBLES 2.5D · {sourceLabel} · Cliquez une bulle pour trader l’actif
              </text>

              {bubbles.map((b) => {
                const isPositive = b.pct >= 0;
                const isSelected = activeBase === b.coin.symbol;
                const isHovered = hoveredId === b.coin.id;
                const fontSizeSym = Math.max(10, Math.min(18, Math.round(b.r * 0.34)));
                const fontSizePct = Math.max(9, Math.min(14, Math.round(b.r * 0.25)));

                return (
                  <g
                    key={b.coin.id}
                    transform={`translate(${b.x}, ${b.y})`}
                    onClick={() => onSelectCoin(b.coin)}
                    onMouseEnter={() => setHoveredId(b.coin.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r={b.r}
                      fill={isPositive ? 'url(#bubbleGreen)' : 'url(#bubbleRed)'}
                      stroke={
                        isSelected
                          ? '#E7C796'
                          : isHovered
                            ? '#FFFFFF'
                            : isPositive
                              ? '#34d399'
                              : '#E11D64'
                      }
                      strokeWidth={isSelected ? 3 : isHovered ? 2.2 : 1.4}
                      opacity={hoveredId && !isHovered ? 0.78 : 1}
                    />

                    {b.coin.image && b.r >= 32 && (
                      <image
                        href={b.coin.image}
                        x={-Math.round(b.r * 0.26)}
                        y={-Math.round(b.r * 0.68)}
                        width={Math.round(b.r * 0.52)}
                        height={Math.round(b.r * 0.52)}
                        style={{ clipPath: 'circle(50%)' }}
                      />
                    )}

                    <text
                      y={b.coin.image && b.r >= 32 ? Math.round(b.r * 0.14) : -2}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontWeight="700"
                      fontSize={fontSizeSym}
                      fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                    >
                      {b.coin.symbol}
                    </text>

                    <text
                      y={b.coin.image && b.r >= 32 ? Math.round(b.r * 0.44) : fontSizePct + 4}
                      textAnchor="middle"
                      fill={isPositive ? '#a7f3d0' : '#fecdd3'}
                      fontWeight="700"
                      fontSize={fontSizePct}
                      fontFamily="monospace"
                    >
                      {isPositive ? '+' : ''}
                      {b.pct.toFixed(2)}%
                    </text>

                    {b.r >= 46 && (
                      <text
                        y={Math.round(b.r * 0.7)}
                        textAnchor="middle"
                        fill="#C8B9C1"
                        fontSize="9.5"
                        fontFamily="monospace"
                      >
                        {formatCoinPrice(b.coin.price)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {hoveredBubble && (
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/15 bg-[#140F12]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
                <div className="flex items-center gap-2 font-bold text-white">
                  <span>
                    #{hoveredBubble.coin.rank} {hoveredBubble.coin.name} ({hoveredBubble.coin.symbol})
                  </span>
                  <span className="font-mono text-[#E7C796]">
                    {formatCoinPrice(hoveredBubble.coin.price)}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-[11px] font-mono tabular-nums text-[#C8B9C1]">
                  <span>1h: {hoveredBubble.coin.change1h >= 0 ? '+' : ''}{hoveredBubble.coin.change1h}%</span>
                  <span>24h: {hoveredBubble.coin.change24h >= 0 ? '+' : ''}{hoveredBubble.coin.change24h}%</span>
                  <span>7j: {hoveredBubble.coin.change7d >= 0 ? '+' : ''}{hoveredBubble.coin.change7d}%</span>
                  <span>MCap: {formatCompactUsd(hoveredBubble.coin.marketCap)}</span>
                  <span>Vol 24h: {formatCompactUsd(hoveredBubble.coin.volume24h)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const MiniSparklineSvg: React.FC<{ points: number[]; positive: boolean }> = ({ points, positive }) => {
  if (!points || points.length < 2) {
    return <span className="text-[10px] text-[#9B8992]">—</span>;
  }
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const w = 104;
  const h = 30;
  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 3 - ((v - min) / range) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <polyline
        fill="none"
        stroke={positive ? '#10b981' : '#E11D64'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
};

export const CoinMarketCapGraphAndTable: React.FC<{
  coins: CryptoBubbleCmcCoin[];
  globalStats: {
    totalMarketCapUsd: number;
    totalVolume24hUsd: number;
    btcDominancePct: number;
    gainersCount: number;
    losersCount: number;
  };
  activeSymbol: string;
  sourceLabel: string;
  loading?: boolean;
  onRefresh: () => void;
  onSelectCoin: (coin: CryptoBubbleCmcCoin) => void;
}> = ({ coins, globalStats, activeSymbol, sourceLabel, loading, onRefresh, onSelectCoin }) => {
  const [search, setSearch] = useState('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeBase = activeSymbol.split('/')[0]?.toUpperCase();
  const selectedCoin = useMemo(
    () => coins.find((c) => c.symbol === activeBase) || coins[0] || null,
    [coins, activeBase]
  );

  const filteredCoins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return coins;
    return coins.filter(
      (c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
  }, [coins, search]);

  const chartStats = useMemo(() => {
    if (!selectedCoin || !selectedCoin.sparkline7d || selectedCoin.sparkline7d.length < 2) {
      return null;
    }
    const pts = selectedCoin.sparkline7d;
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const range = max - min || 1;
    const W = 820;
    const H = 200;
    const padX = 12;
    const padY = 18;
    const coords = pts.map((v, idx) => ({
      x: padX + (idx / (pts.length - 1)) * (W - padX * 2),
      y: H - padY - ((v - min) / range) * (H - padY * 2),
      price: v,
    }));
    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${H - 6} L ${coords[0].x.toFixed(1)} ${H - 6} Z`;
    const isUp = selectedCoin.change7d >= 0;
    return { coords, linePath, areaPath, min, max, W, H, isUp };
  }, [selectedCoin]);

  const hoveredPoint =
    hoverIdx !== null && chartStats?.coords[hoverIdx] ? chartStats.coords[hoverIdx] : null;

  return (
    <div className="space-y-4">
      {/* Global CoinMarketCap Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D0B0E] px-3.5 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4 tabular-nums">
          <span>
            <span className="text-[#9B8992]">Market Cap Top : </span>
            <strong className="text-white">{formatCompactUsd(globalStats.totalMarketCapUsd)}</strong>
          </span>
          <span>
            <span className="text-[#9B8992]">Vol 24h : </span>
            <strong className="text-[#E7C796]">{formatCompactUsd(globalStats.totalVolume24hUsd)}</strong>
          </span>
          <span>
            <span className="text-[#9B8992]">Dominance BTC : </span>
            <strong className="text-[#E7C796]">{globalStats.btcDominancePct}%</strong>
          </span>
          <span>
            <span className="text-emerald-400 font-semibold">{globalStats.gainersCount} Hausses</span>
            <span className="mx-1 text-white/20">/</span>
            <span className="text-rose-400 font-semibold">{globalStats.losersCount} Baisses</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 text-[#E7C796] ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser CMC</span>
          </button>
          <a
            href="https://coinmarketcap.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E7C796]/40 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15"
          >
            <span>CoinMarketCap</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Selected Coin CoinMarketCap 7-Day Area Chart */}
      {selectedCoin && chartStats && (
        <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {selectedCoin.image && (
                <img
                  src={selectedCoin.image}
                  alt={selectedCoin.symbol}
                  className="h-8 w-8 rounded-full border border-white/15"
                />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#E7C796]">#{selectedCoin.rank}</span>
                  <span className="text-sm font-bold text-white">{selectedCoin.name}</span>
                  <span className="text-xs font-mono text-[#9B8992]">{selectedCoin.symbol}</span>
                  <span className="text-[10px] font-mono text-[#A896A0]">· {sourceLabel}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums text-[#9B8992]">
                  <span>MCap: <strong className="text-white">{formatCompactUsd(selectedCoin.marketCap)}</strong></span>
                  <span>Vol 24h: <strong className="text-white">{formatCompactUsd(selectedCoin.volume24h)}</strong></span>
                  <span>High 24h: <strong className="text-emerald-400">{formatCoinPrice(selectedCoin.high24h)}</strong></span>
                  <span>Low 24h: <strong className="text-rose-400">{formatCoinPrice(selectedCoin.low24h)}</strong></span>
                </div>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <div className="text-xl font-bold text-white font-mono">
                {hoveredPoint ? formatCoinPrice(hoveredPoint.price) : formatCoinPrice(selectedCoin.price)}
              </div>
              <div className="flex items-center justify-end gap-2 text-[11px] font-mono font-bold">
                <span className={selectedCoin.change1h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  1h: {selectedCoin.change1h >= 0 ? '+' : ''}{selectedCoin.change1h}%
                </span>
                <span className={selectedCoin.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  24h: {selectedCoin.change24h >= 0 ? '+' : ''}{selectedCoin.change24h}%
                </span>
                <span className={selectedCoin.change7d >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  7j: {selectedCoin.change7d >= 0 ? '+' : ''}{selectedCoin.change7d}%
                </span>
              </div>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartStats.W} ${chartStats.H}`}
            className="w-full h-44 block cursor-crosshair"
            onMouseLeave={() => setHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
              const idx = Math.round(relX * (chartStats.coords.length - 1));
              setHoverIdx(idx);
            }}
          >
            <defs>
              <linearGradient id="cmcAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={chartStats.isUp ? '#10b981' : '#E11D64'}
                  stopOpacity="0.34"
                />
                <stop
                  offset="100%"
                  stopColor={chartStats.isUp ? '#10b981' : '#E11D64'}
                  stopOpacity="0.01"
                />
              </linearGradient>
            </defs>
            <path d={chartStats.areaPath} fill="url(#cmcAreaGrad)" />
            <path
              d={chartStats.linePath}
              fill="none"
              stroke={chartStats.isUp ? '#10b981' : '#E11D64'}
              strokeWidth="2.4"
            />
            {hoveredPoint && (
              <>
                <line
                  x1={hoveredPoint.x}
                  x2={hoveredPoint.x}
                  y1={6}
                  y2={chartStats.H - 6}
                  stroke="#A896A0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <circle
                  cx={hoveredPoint.x}
                  cy={hoveredPoint.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke={chartStats.isUp ? '#10b981' : '#E11D64'}
                  strokeWidth="2"
                />
              </>
            )}
          </svg>
        </div>
      )}

      {/* Search + Ranking Table */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#E7C796]" />
            Classement CoinMarketCap Live &amp; Graphiques 7 Jours (Cliquez une ligne pour trader)
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#9B8992] absolute left-2.5 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher crypto..."
              className="h-7 w-44 rounded-md border border-white/10 bg-[#0D0B0E] pl-7 pr-2 text-[11px] text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-white/10 bg-[#0D0B0E]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#140F12] border-b border-white/10 text-[10px] uppercase text-[#9B8992]">
              <tr>
                <th className="py-2 px-3">#</th>
                <th className="py-2 pr-3">Crypto</th>
                <th className="py-2 pr-3 text-right">Prix USD</th>
                <th className="py-2 pr-3 text-right">1h %</th>
                <th className="py-2 pr-3 text-right">24h %</th>
                <th className="py-2 pr-3 text-right">7j %</th>
                <th className="py-2 pr-3 text-right hidden sm:table-cell">Market Cap</th>
                <th className="py-2 pr-3 text-right">Graph 7J</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filteredCoins.map((c) => {
                const isActive = activeBase === c.symbol;
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCoin(c)}
                    className={`cursor-pointer transition-colors ${
                      isActive ? 'bg-[#E11D64]/10' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2 px-3 text-[11px] font-mono text-[#9B8992] tabular-nums">
                      {c.rank}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-2">
                        {c.image && (
                          <img src={c.image} alt={c.symbol} className="h-5 w-5 rounded-full" />
                        )}
                        <div>
                          <span className="font-bold text-white">{c.name}</span>
                          <span className="ml-1.5 text-[10px] font-mono text-[#9B8992]">
                            {c.symbol}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-right font-mono font-semibold text-white tabular-nums">
                      {formatCoinPrice(c.price)}
                    </td>
                    <td
                      className={`py-2 pr-3 text-right font-mono tabular-nums ${
                        c.change1h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {c.change1h >= 0 ? '+' : ''}
                      {c.change1h}%
                    </td>
                    <td
                      className={`py-2 pr-3 text-right font-mono font-semibold tabular-nums ${
                        c.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {c.change24h >= 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {c.change24h >= 0 ? '+' : ''}
                        {c.change24h}%
                      </span>
                    </td>
                    <td
                      className={`py-2 pr-3 text-right font-mono tabular-nums ${
                        c.change7d >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {c.change7d >= 0 ? '+' : ''}
                      {c.change7d}%
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-[#C8B9C1] tabular-nums hidden sm:table-cell">
                      {formatCompactUsd(c.marketCap)}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex justify-end">
                        <MiniSparklineSvg points={c.sparkline7d} positive={c.change7d >= 0} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
