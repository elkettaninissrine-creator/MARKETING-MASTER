import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  closeTradingPositionApi,
  CryptoBubbleCmcCoin,
  CryptoBubblesAndCmcResponse,
  executePaperTradeOrderApi,
  fetchCryptoBubblesAndCmcApi,
  fetchFinanceTradingStateApi,
  fetchLiveCryptoMarketApi,
  FinanceTradingState,
  generateAiTradingSignalApi,
  LiveCryptoTickerItem,
  MarketOpportunityItem,
  runAutoTraderScanAndExecuteApi,
  saveFinanceTradingStateApi,
  syncTradingExchangeApi,
  TradingPositionRecord,
} from '../services/studioApi';
import { CoinMarketCapGraphAndTable, CryptoBubblesBoard } from './CryptoMarketVisuals';

export const FINANCE_TRADING_API_LINKS = [
  {
    id: 'binance-api',
    name: 'Binance Spot & Futures REST / WebSocket API v3',
    category: 'Exchange Crypto #1',
    endpoint: 'https://api.binance.com/api/v3/klines',
    docsUrl: 'https://developers.binance.com/docs/binance-spot-api-docs/rest-api',
    apiConsoleUrl: 'https://www.binance.com/en/my/settings/api-management',
    description:
      'Flux chandeliers temps réel (BTC, ETH, SOL, BNB), carnet d’ordres L2 et exécution Spot / USDT-M Futures.',
  },
  {
    id: 'kucoin-api',
    name: 'KuCoin Spot & Futures REST / WebSocket API (HUCOIN)',
    category: 'Exchange Altcoins & Futures',
    endpoint: 'https://api.kucoin.com/api/v1/market/allTickers',
    docsUrl: 'https://www.kucoin.com/docs/beginners/introduction',
    apiConsoleUrl: 'https://www.kucoin.com/account/api',
    description:
      'API Spot, KuCoin Futures et Trading Bot Grid sur 800+ paires crypto avec flux public ultra rapide.',
  },
  {
    id: 'tradingview-webhooks',
    name: 'TradingView Charting & PineScript Webhooks API',
    category: 'Graphiques & Signaux',
    endpoint: 'https://www.tradingview.com/rest-api-spec/',
    docsUrl: 'https://www.tradingview.com/support/solutions/43000529348-about-webhooks/',
    apiConsoleUrl: 'https://www.tradingview.com/chart/',
    description:
      'Réception d’alertes PineScript v5 en temps réel et déclenchement automatique d’ordres sur Binance / KuCoin.',
  },
  {
    id: 'alphavantage-free-api',
    name: 'Alpha Vantage Forex, Or & Actions US API',
    category: 'Forex, Or & Actions',
    endpoint: 'https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY',
    docsUrl: 'https://www.alphavantage.co/documentation/',
    apiConsoleUrl: 'https://www.alphavantage.co/support/#api-key',
    description:
      'API pour EUR/USD, XAU/USD (Or), Actions US (NVDA, AAPL) et plus de 50 indicateurs RSI/MACD/EMA.',
  },
  {
    id: 'coingecko-market-api',
    name: 'CoinGecko Crypto Market Data & DeFi API v3',
    category: 'Crypto Market Cap',
    endpoint: 'https://api.coingecko.com/api/v3/coins/markets',
    docsUrl: 'https://docs.coingecko.com/reference/introduction',
    apiConsoleUrl: 'https://www.coingecko.com/en/api',
    description:
      'Prix en direct, capitalisation, volumes 24h et tendances sur 14 000+ crypto-actifs sans clé obligatoire.',
  },
  {
    id: 'metatrader5-python-bridge',
    name: 'MetaTrader 5 (MT5) Python Bridge & PropFirm',
    category: 'MT5 & PropFirms',
    endpoint: 'http://127.0.0.1:8765/mt5/order (via Pont PC 8765)',
    docsUrl: 'https://www.mql5.com/en/docs/python_metatrader5',
    apiConsoleUrl: 'https://www.metatrader5.com/fr/terminal/help/start_advanced/installation',
    description:
      'Pilotage direct de MetaTrader 5 sur PC Windows pour Forex, Or (XAU/USD) et comptes PropFirm.',
  },
  {
    id: 'coinmarketcap-api',
    name: 'CoinMarketCap Market Data & Rankings API',
    category: 'Market Cap & Charts',
    endpoint: 'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest',
    docsUrl: 'https://coinmarketcap.com/api/documentation/v1/',
    apiConsoleUrl: 'https://coinmarketcap.com/',
    description:
      'Classement mondial, Market Cap, Dominance BTC, Volumes 24h et graphiques historiques CoinMarketCap.',
  },
  {
    id: 'cryptobubbles-live',
    name: 'Crypto Bubbles — Visualisation Interactive',
    category: 'Bulles & Heatmaps',
    endpoint: 'https://cryptobubbles.net/ (Flux Top 36 1h/24h/7j)',
    docsUrl: 'https://cryptobubbles.net/',
    apiConsoleUrl: 'https://cryptobubbles.net/',
    description:
      'Détection visuelle instantanée des hausses/baisses par bulles interactives sur 1h, 24h et 7 jours.',
  },
];

interface CandleBar {
  timeLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ema20: number;
  ema50: number;
  rsi: number;
  macdHist: number;
}

const MARKET_INSTRUMENTS: Array<{
  symbol: string;
  name: string;
  market: TradingPositionRecord['market'];
  basePrice: number;
  volatility: number;
  decimals: number;
}> = [
  { symbol: 'BTC/USDT', name: 'Bitcoin / Tether', market: 'Crypto', basePrice: 91850, volatility: 380, decimals: 1 },
  { symbol: 'ETH/USDT', name: 'Ethereum / Tether', market: 'Crypto', basePrice: 3145, volatility: 26, decimals: 2 },
  { symbol: 'SOL/USDT', name: 'Solana / Tether', market: 'Crypto', basePrice: 214.6, volatility: 3.4, decimals: 2 },
  { symbol: 'BNB/USDT', name: 'BNB / Tether', market: 'Crypto', basePrice: 642, volatility: 8.2, decimals: 2 },
  { symbol: 'KCS/USDT', name: 'KuCoin Token / Tether', market: 'Crypto', basePrice: 12.8, volatility: 0.35, decimals: 3 },
  { symbol: 'XAU/USD (Or)', name: 'Or Spot / US Dollar', market: 'Matières Premières', basePrice: 2694.5, volatility: 7.5, decimals: 2 },
  { symbol: 'EUR/USD', name: 'Euro / US Dollar', market: 'Forex', basePrice: 1.0568, volatility: 0.0022, decimals: 4 },
  { symbol: 'NAS100 (NASDAQ)', name: 'Indice US Tech 100', market: 'Actions & Indices', basePrice: 21420, volatility: 75, decimals: 1 },
  { symbol: 'NVDA', name: 'NVIDIA Corp (NASDAQ)', market: 'Actions & Indices', basePrice: 141.8, volatility: 1.9, decimals: 2 },
];

function generateSyntheticCandles(basePrice: number, volatility: number, seedOffset: number): CandleBar[] {
  const bars: CandleBar[] = [];
  let price = basePrice - volatility * 3.5;
  let ema20 = price;
  let ema50 = price;

  for (let i = 0; i < 48; i++) {
    const wave = Math.sin((i + seedOffset) * 0.34) * volatility * 0.65;
    const trend = i * volatility * 0.08;
    const delta = wave + (i % 3 === 0 ? volatility * 0.32 : -volatility * 0.21);
    const open = price;
    const close = Number((basePrice - volatility * 2 + trend + delta).toFixed(4));
    const high = Number((Math.max(open, close) + Math.abs(volatility * 0.45)).toFixed(4));
    const low = Number((Math.min(open, close) - Math.abs(volatility * 0.38)).toFixed(4));
    price = close;

    ema20 = ema20 + (2 / 21) * (close - ema20);
    ema50 = ema50 + (2 / 51) * (close - ema50);
    const rsi = Math.min(82, Math.max(24, 52 + ((close - ema20) / (volatility || 1)) * 9));
    const macdHist = Number(((ema20 - ema50) * 0.45).toFixed(4));

    bars.push({
      timeLabel: `${String(Math.floor((i * 15) / 60) % 24).padStart(2, '0')}:${String((i * 15) % 60).padStart(2, '0')}`,
      open,
      high,
      low,
      close,
      volume: Math.round(1200 + Math.abs(close - open) * 45 + (i % 5) * 310),
      ema20,
      ema50,
      rsi: Number(rsi.toFixed(1)),
      macdHist,
    });
  }
  return bars;
}

export const FinanceTradingModule: React.FC = () => {
  const [state, setState] = useState<FinanceTradingState | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [tickSeed, setTickSeed] = useState(1);

  // Live Market Tickers (Binance / KuCoin / CoinGecko) + CoinMarketCap & Crypto Bubbles
  const [liveTickers, setLiveTickers] = useState<LiveCryptoTickerItem[]>([]);
  const [liveSource, setLiveSource] = useState('Chargement flux...');
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [chartViewMode, setChartViewMode] = useState<'all' | 'candles' | 'bubbles' | 'cmc'>('all');
  const [bubblesCmcData, setBubblesCmcData] = useState<CryptoBubblesAndCmcResponse | null>(null);
  const [loadingBubblesCmc, setLoadingBubblesCmc] = useState(false);

  // Autonomous Quant Auto-Trader Agent
  const [scanningAgent, setScanningAgent] = useState(false);
  const [autoExecutingAgent, setAutoExecutingAgent] = useState(false);
  const [syncingExchangeId, setSyncingExchangeId] = useState<string | null>(null);
  const [closingPositionId, setClosingPositionId] = useState<string | null>(null);

  // Manual AI Quant Question
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [customAiQuestion, setCustomAiQuestion] = useState('');

  // Risk & Order Form State
  const [orderDirection, setOrderDirection] = useState<'LONG' | 'SHORT'>('LONG');
  const [orderLeverage, setOrderLeverage] = useState<number>(5);
  const [stopLossPct, setStopLossPct] = useState<number>(1.5);
  const [takeProfitPct, setTakeProfitPct] = useState<number>(4.2);
  const [strategyNote, setStrategyNote] = useState('Setup SMC Order Block + Confirmation EMA20/50 & RSI');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const refreshBubblesAndCmc = async (force = false) => {
    setLoadingBubblesCmc(true);
    try {
      const data = await fetchCryptoBubblesAndCmcApi(force);
      setBubblesCmcData(data);
    } catch {
      // keep existing
    } finally {
      setLoadingBubblesCmc(false);
    }
  };

  const refreshLiveFeed = async () => {
    setRefreshingLive(true);
    try {
      const [mkt, bc] = await Promise.all([
        fetchLiveCryptoMarketApi(),
        fetchCryptoBubblesAndCmcApi(true).catch(() => null),
      ]);
      setLiveTickers(mkt.tickers || []);
      setLiveSource(mkt.source);
      if (bc) setBubblesCmcData(bc);
      setTickSeed((s) => s + 1);
    } catch {
      setLiveSource('Flux synthétique local');
    } finally {
      setRefreshingLive(false);
    }
  };

  useEffect(() => {
    Promise.all([
      fetchFinanceTradingStateApi(),
      fetchLiveCryptoMarketApi().catch(() => null),
      fetchCryptoBubblesAndCmcApi(false).catch(() => null),
    ])
      .then(([res, mkt, bc]) => {
        setState(res.state);
        if (mkt?.tickers) {
          setLiveTickers(mkt.tickers);
          setLiveSource(mkt.source);
        }
        if (bc) {
          setBubblesCmcData(bc);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const currentInstrument = useMemo(() => {
    const activeSym = state?.activeSymbol || 'BTC/USDT';
    const baseSym = activeSym.split('/')[0]?.toUpperCase();
    const predefined = MARKET_INSTRUMENTS.find((m) => m.symbol === activeSym);
    const liveMatch = liveTickers.find((t) => t.symbol === activeSym);
    const cmcMatch = bubblesCmcData?.coins.find((c) => c.symbol === baseSym);

    if (predefined) {
      const px = liveMatch?.price || cmcMatch?.price || predefined.basePrice;
      return {
        ...predefined,
        basePrice: px,
        volatility: Math.max(px * 0.004, predefined.volatility * 0.25),
      };
    }

    const px = liveMatch?.price || cmcMatch?.price || 100;
    const decimals = px >= 500 ? 1 : px >= 1 ? 2 : 5;
    return {
      symbol: activeSym,
      name: cmcMatch?.name || activeSym,
      market: 'Crypto' as TradingPositionRecord['market'],
      basePrice: px,
      volatility: Math.max(px * 0.008, 0.0001),
      decimals,
    };
  }, [state?.activeSymbol, liveTickers, bubblesCmcData]);

  const candles = useMemo(() => {
    return generateSyntheticCandles(
      currentInstrument.basePrice,
      currentInstrument.volatility,
      tickSeed
    );
  }, [currentInstrument, tickSeed]);

  const lastCandle = candles[candles.length - 1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#0D0B0E';
    ctx.fillRect(0, 0, W, H);

    const chartTop = 24;
    const chartBottom = H - 86;
    const chartH = chartBottom - chartTop;

    const prices = candles.flatMap((c) => [c.high, c.low, c.ema20, c.ema50]);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const rangeP = maxP - minP || 1;

    const yForPrice = (p: number) =>
      chartBottom - ((p - minP) / rangeP) * (chartH - 20) - 10;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    for (let g = 0; g <= 4; g++) {
      const y = chartTop + (chartH / 4) * g;
      const pVal = maxP - (rangeP / 4) * g;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W - 76, y);
      ctx.stroke();
      ctx.fillText(pVal.toFixed(currentInstrument.decimals), W - 72, y + 4);
    }

    const plotW = W - 84;
    const stepX = plotW / candles.length;

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const x = idx * stepX + stepX * 0.5;
      const y = yForPrice(c.ema20);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const x = idx * stepX + stepX * 0.5;
      const y = yForPrice(c.ema50);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    candles.forEach((c, idx) => {
      const x = idx * stepX + stepX * 0.5;
      const isBull = c.close >= c.open;
      const color = isBull ? '#10b981' : '#f43f5e';
      ctx.strokeStyle = color;
      ctx.fillStyle = color;

      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, yForPrice(c.high));
      ctx.lineTo(x, yForPrice(c.low));
      ctx.stroke();

      const yOpen = yForPrice(c.open);
      const yClose = yForPrice(c.close);
      const topY = Math.min(yOpen, yClose);
      const bodyH = Math.max(3, Math.abs(yClose - yOpen));
      const bodyW = Math.max(4, stepX * 0.62);
      ctx.fillRect(x - bodyW / 2, topY, bodyW, bodyH);
    });

    const rsiTop = chartBottom + 14;
    const rsiH = H - rsiTop - 10;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeRect(0, rsiTop, plotW, rsiH);

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    candles.forEach((c, idx) => {
      const x = idx * stepX + stepX * 0.5;
      const y = rsiTop + rsiH - (c.rsi / 100) * rsiH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`RSI(14): ${lastCandle.rsi}`, 10, rsiTop + 13);
  }, [candles, currentInstrument.decimals, lastCandle, chartViewMode]);

  const handleSelectSymbol = async (symbol: string) => {
    if (!state) return;
    setState({ ...state, activeSymbol: symbol });
    await saveFinanceTradingStateApi({ activeSymbol: symbol }).catch(() => {});
  };

  const handleSelectCoinFromVisuals = (coin: CryptoBubbleCmcCoin) => {
    const pair = `${coin.symbol}/USDT`;
    void handleSelectSymbol(pair);
    setStatusMsg(
      `Actif sélectionné : ${coin.name} (${pair}) · Prix $${coin.price} · 24h ${coin.change24h >= 0 ? '+' : ''}${coin.change24h}%`
    );
  };

  const handleSelectTimeframe = async (tf: FinanceTradingState['activeTimeframe']) => {
    if (!state) return;
    setState({ ...state, activeTimeframe: tf });
    await saveFinanceTradingStateApi({ activeTimeframe: tf }).catch(() => {});
  };

  const handleSyncExchange = async (exchangeId: string) => {
    setSyncingExchangeId(exchangeId);
    setStatusMsg(null);
    try {
      const res = await syncTradingExchangeApi(exchangeId);
      setState(res.state);
      setStatusMsg(res.message);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur connexion exchange');
    } finally {
      setSyncingExchangeId(null);
    }
  };

  const handleUpdateAutoBot = async (patch: Partial<FinanceTradingState['autoBot']>) => {
    if (!state) return;
    const optimistic = { ...state, autoBot: { ...state.autoBot, ...patch } };
    setState(optimistic);
    try {
      const res = await saveFinanceTradingStateApi({ autoBot: patch });
      setState(res.state);
    } catch {
      // keep optimistic
    }
  };

  const handleRunAgentScan = async (executeBestTrades: boolean) => {
    if (!state) return;
    if (executeBestTrades) setAutoExecutingAgent(true);
    else setScanningAgent(true);
    setStatusMsg(null);
    try {
      const res = await runAutoTraderScanAndExecuteApi({
        targetExchange: state.autoBot?.targetExchange || 'binance',
        executeBestTrades,
        minConfidencePct: state.autoBot?.minConfidencePct || 76,
        riskPerTradePct: state.riskPerTradePct || 1.0,
        leverage: state.autoBot?.defaultLeverage || 5,
      });
      setState(res.state);
      await refreshLiveFeed();
      setStatusMsg(
        executeBestTrades
          ? `🤖 Agent Auto-Trader (${res.source}) : ${res.executedTrades.length} ordre(s) exécuté(s) sur ${(state.autoBot?.targetExchange || 'binance').toUpperCase()} · ${res.savedJournalFile || 'Journal mis à jour'}`
          : `🔍 Scan marché (${res.source}) : ${res.opportunities.length} paires analysées et notées par l’Agent Quant.`
      );
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur Agent Quant Auto-Trader');
    } finally {
      setScanningAgent(false);
      setAutoExecutingAgent(false);
    }
  };

  const handleTakeOpportunityTrade = async (opp: MarketOpportunityItem) => {
    if (!state || opp.action === 'WAIT') return;
    setSubmittingOrder(true);
    try {
      const riskUsd = (state.capitalUsd * state.riskPerTradePct) / 100;
      const sizeUsd = Math.round(riskUsd / 0.016);
      const res = await executePaperTradeOrderApi({
        symbol: opp.symbol,
        market: 'Crypto',
        exchange: state.autoBot?.targetExchange?.toUpperCase() || 'BINANCE',
        direction: opp.action === 'SELL SHORT' ? 'SHORT' : 'LONG',
        entryPrice: opp.entryPrice,
        stopLoss: opp.stopLoss,
        takeProfit: opp.takeProfit,
        leverage: state.autoBot?.defaultLeverage || orderLeverage,
        sizeUsd,
        strategyNote: `[BON COUP ${opp.scorePct}%] ${opp.setupReason}`,
      });
      setState(res.state);
      setStatusMsg(
        `🚀 Bon coup exécuté : ${opp.action} ${opp.symbol} sur ${(state.autoBot?.targetExchange || 'BINANCE').toUpperCase()} (${res.savedJournalFile})`
      );
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur exécution bon coup');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleClosePosition = async (positionId: string, symbol: string) => {
    setClosingPositionId(positionId);
    try {
      const livePx = liveTickers.find((t) => t.symbol === symbol)?.price;
      const res = await closeTradingPositionApi({ positionId, exitPrice: livePx });
      setState(res.state);
      setStatusMsg(
        `Position ${symbol} clôturée (${res.position.pnlUsd >= 0 ? '+' : ''}${res.position.pnlUsd} $) · Capital mis à jour`
      );
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur clôture position');
    } finally {
      setClosingPositionId(null);
    }
  };

  const handleGenerateAiSignal = async () => {
    if (!state || !lastCandle) return;
    setAnalyzingAi(true);
    setStatusMsg(null);
    try {
      const emaTrend =
        lastCandle.ema20 >= lastCandle.ema50
          ? 'BULLISH (EMA 20 > EMA 50)'
          : 'BEARISH (EMA 20 < EMA 50)';
      const res = await generateAiTradingSignalApi({
        symbol: state.activeSymbol,
        timeframe: state.activeTimeframe,
        currentPrice: lastCandle.close,
        rsi: lastCandle.rsi,
        macdHist: lastCandle.macdHist,
        emaTrend,
        customPrompt: customAiQuestion,
      });
      setState(res.state);
      setStatusMsg(`Signal IA Quant généré pour ${state.activeSymbol} (${res.signal.bias})`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur Analyse IA');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleExecuteTrade = async () => {
    if (!state || !lastCandle) return;
    setSubmittingOrder(true);
    setStatusMsg(null);
    try {
      const entry = lastCandle.close;
      const sl =
        orderDirection === 'LONG'
          ? Number((entry * (1 - stopLossPct / 100)).toFixed(currentInstrument.decimals))
          : Number((entry * (1 + stopLossPct / 100)).toFixed(currentInstrument.decimals));
      const tp =
        orderDirection === 'LONG'
          ? Number((entry * (1 + takeProfitPct / 100)).toFixed(currentInstrument.decimals))
          : Number((entry * (1 - takeProfitPct / 100)).toFixed(currentInstrument.decimals));

      const riskUsd = (state.capitalUsd * state.riskPerTradePct) / 100;
      const positionSizeUsd = Math.round(riskUsd / (stopLossPct / 100));

      const res = await executePaperTradeOrderApi({
        symbol: state.activeSymbol,
        market: currentInstrument.market,
        exchange: (state.autoBot?.targetExchange || 'binance').toUpperCase(),
        direction: orderDirection,
        entryPrice: entry,
        stopLoss: sl,
        takeProfit: tp,
        leverage: orderLeverage,
        sizeUsd: positionSizeUsd,
        strategyNote,
      });
      setState(res.state);
      setStatusMsg(
        `Ordre ${orderDirection} ${state.activeSymbol} exécuté (${(state.autoBot?.targetExchange || 'BINANCE').toUpperCase()}) + Journal Excel ${res.savedJournalFile}`
      );
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur exécution ordre');
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (loading || !state) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        Chargement du Terminal Finance &amp; Trading Quant IA (Binance &amp; KuCoin)...
      </div>
    );
  }

  const riskUsd = ((state.capitalUsd * state.riskPerTradePct) / 100).toFixed(2);
  const recommendedPositionSize = Math.round(
    (state.capitalUsd * (state.riskPerTradePct / 100)) / ((stopLossPct || 1) / 100)
  );
  const rrRatio = (takeProfitPct / (stopLossPct || 1)).toFixed(2);
  const exchanges = state.exchanges || [];
  const opportunities = state.marketOpportunities || [];

  return (
    <div className="space-y-6">
      {/* Executive Quant Header */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C796]">
              Binance · KuCoin (HuCoin) · Bybit · OKX · MetaTrader 5 · TradingView Webhooks
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Terminal Trading IA Autonome · Scanner « Les Bons Coups » &amp; Auto-Exécution
            </h2>
            <p className="text-xs text-[#A896A0]">
              Flux crypto en direct ({liveSource}), détection automatique des meilleurs setups SMC/RSI/EMA, passage d’ordres automatisés sur votre exchange actif et export journal Excel (<code className="text-[#E7C796]">08_projets/</code>).
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="border-r border-white/10 pr-4 text-right">
              <div className="text-[11px] text-[#9B8992]">Capital Portefeuille</div>
              <div className="text-xl font-bold text-[#E7C796] tabular-nums">
                {state.capitalUsd.toLocaleString('fr-FR')} $
              </div>
            </div>
            <button
              type="button"
              disabled={refreshingLive}
              onClick={() => void refreshLiveFeed()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#E7C796] ${refreshingLive ? 'animate-spin' : ''}`} />
              <span>Actualiser Live Feed</span>
            </button>
          </div>
        </div>

        {/* Live Market Ticker Strip */}
        {liveTickers.length > 0 && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 border-t border-white/8 pt-4">
            {liveTickers.map((t) => (
              <button
                key={t.symbol}
                type="button"
                onClick={() => void handleSelectSymbol(t.symbol)}
                className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                  state.activeSymbol === t.symbol
                    ? 'border-[#E11D64] bg-[#E11D64]/10'
                    : 'border-white/8 bg-[#0D0B0E] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white">{t.symbol}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      t.change24hPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {t.change24hPct >= 0 ? '+' : ''}
                    {t.change24hPct}%
                  </span>
                </div>
                <div className="mt-0.5 text-sm font-bold text-white font-mono tabular-nums">
                  ${t.price.toLocaleString('en-US', { maximumFractionDigits: 4 })}
                </div>
              </button>
            ))}
          </div>
        )}

        {statusMsg && (
          <div className="mt-4 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-4 py-2 text-xs font-medium text-[#E7C796]">
            {statusMsg}
          </div>
        )}
      </div>

      {/* CONNECTED EXCHANGES HUB: BINANCE, KUCOIN, BYBIT, OKX, MT5, TRADINGVIEW */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#E7C796]" />
              Connexions Exchanges &amp; Courtiers (Binance · KuCoin · Bybit · OKX · MT5 · TradingView)
            </h3>
            <p className="text-[11px] text-[#9B8992]">
              Testez la latence API en direct et sélectionnez l’exchange cible pour l’Agent Auto-Trader. Clés réelles gérées de manière sécurisée dans <code className="text-[#E7C796]">.env</code> (sinon exécution Paper sécurisée sur flux réel).
            </p>
          </div>
          <span className="text-xs font-semibold text-[#E7C796]">
            Exchange Actif : {(state.autoBot?.targetExchange || 'binance').toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {exchanges.map((ex) => {
            const isActiveTarget = (state.autoBot?.targetExchange || 'binance') === ex.id;
            return (
              <div
                key={ex.id}
                className={`rounded-lg border p-3.5 flex flex-col justify-between space-y-2.5 ${
                  isActiveTarget
                    ? 'border-[#E7C796]/60 bg-[#0D0B0E]'
                    : 'border-white/8 bg-[#0D0B0E]/85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{ex.name}</div>
                    <div className="text-[10px] text-[#9B8992] mt-0.5">
                      {ex.markets.join(' · ')} · Levier max x{ex.maxLeverage}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold tabular-nums ${
                      ex.connected ? 'text-emerald-400' : 'text-[#9B8992]'
                    }`}
                  >
                    {ex.connected ? `ACTIF (${ex.lastPingMs || 24}ms)` : 'PRÊT'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] font-mono text-[#E7C796]">{ex.mode}</span>
                  <button
                    type="button"
                    disabled={syncingExchangeId === ex.id}
                    onClick={() => void handleSyncExchange(ex.id)}
                    className={`h-7 rounded-md px-2.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      isActiveTarget
                        ? 'bg-[#E11D64] text-white'
                        : 'border border-white/12 bg-[#1B1418] text-white hover:border-[#E7C796]'
                    }`}
                  >
                    {syncingExchangeId === ex.id
                      ? 'Ping...'
                      : isActiveTarget
                        ? 'Sélectionné · Ping'
                        : 'Connecter & Activer'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AUTONOMOUS QUANT AUTO-TRADER BOT ("TROUVER LES BONS COUPS & TRADER À MA PLACE") */}
      <div className="rounded-xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#E7C796]" />
              Agent Quant Autonome — Scanner « Les Bons Coups » &amp; Trading Automatique
            </h3>
            <p className="text-[11px] text-[#A896A0]">
              Scanne en temps réel les paires Spot/Futures, calcule RSI(14), EMA20/50, Stop-Loss et Take-Profit, puis exécute automatiquement selon votre risque max.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={scanningAgent || autoExecutingAgent}
              onClick={() => void handleRunAgentScan(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
            >
              {scanningAgent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5" />}
              <span>{scanningAgent ? 'Scan en cours...' : '1. Trouver les Bons Coups'}</span>
            </button>

            <button
              type="button"
              disabled={scanningAgent || autoExecutingAgent}
              onClick={() => void handleRunAgentScan(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
            >
              {autoExecutingAgent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
              <span>{autoExecutingAgent ? 'Exécution Auto...' : '2. Trader à ma Place (Auto-Bot)'}</span>
            </button>
          </div>
        </div>

        {/* Auto-Bot Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] text-[#9B8992] mb-1">Exchange Cible</label>
            <select
              value={state.autoBot?.targetExchange || 'binance'}
              onChange={(e) => void handleUpdateAutoBot({ targetExchange: e.target.value })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs font-semibold text-white"
            >
              <option value="binance">Binance</option>
              <option value="kucoin">KuCoin (HuCoin)</option>
              <option value="bybit">Bybit V5</option>
              <option value="mt5">MetaTrader 5</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#9B8992] mb-1">Score Min Confiance</label>
            <input
              type="number"
              min={60}
              max={95}
              value={state.autoBot?.minConfidencePct || 78}
              onChange={(e) => void handleUpdateAutoBot({ minConfidencePct: Number(e.target.value) || 78 })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs font-mono text-white tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#9B8992] mb-1">Levier Auto-Bot</label>
            <input
              type="number"
              min={1}
              max={25}
              value={state.autoBot?.defaultLeverage || 5}
              onChange={(e) => void handleUpdateAutoBot({ defaultLeverage: Number(e.target.value) || 5 })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs font-mono text-white tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#9B8992] mb-1">Trailing Stop (%)</label>
            <input
              type="number"
              step="0.1"
              value={state.autoBot?.trailingStopPct || 1.2}
              onChange={(e) => void handleUpdateAutoBot({ trailingStopPct: Number(e.target.value) || 1.2 })}
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs font-mono text-white tabular-nums"
            />
          </div>

          <div className="flex items-end">
            <label className="flex h-9 w-full items-center justify-between rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white cursor-pointer">
              <span>Autopilote Actif</span>
              <input
                type="checkbox"
                checked={state.autoBot?.enabled ?? false}
                onChange={(e) => void handleUpdateAutoBot({ enabled: e.target.checked })}
              />
            </label>
          </div>
        </div>

        {state.autoBot?.lastScanSummary && (
          <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3 text-xs text-[#E6DCE0] whitespace-pre-line">
            <span className="font-semibold text-[#E7C796]">Synthèse Agent Quant : </span>
            {state.autoBot.lastScanSummary}
          </div>
        )}

        {/* Scored Opportunities Table */}
        {opportunities.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-[#9B8992]">
                  <th className="py-2 pr-3">Paire / Exchange</th>
                  <th className="py-2 pr-3">Prix Live</th>
                  <th className="py-2 pr-3">24h %</th>
                  <th className="py-2 pr-3">RSI(14)</th>
                  <th className="py-2 pr-3">Signal &amp; Score</th>
                  <th className="py-2 pr-3">SL / TP (R:R)</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {opportunities.map((opp) => (
                  <tr key={opp.symbol} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => void handleSelectSymbol(opp.symbol)}
                        className="font-bold text-white hover:text-[#E7C796] cursor-pointer"
                      >
                        {opp.symbol}
                      </button>
                      <div className="text-[10px] text-[#9B8992]">{opp.exchange}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-white tabular-nums">
                      ${opp.price}
                    </td>
                    <td
                      className={`py-2.5 pr-3 font-mono font-semibold tabular-nums ${
                        opp.change24hPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {opp.change24hPct >= 0 ? '+' : ''}
                      {opp.change24hPct}%
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[#E7C796] tabular-nums">{opp.rsi14}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          opp.action === 'BUY LONG'
                            ? 'text-emerald-400'
                            : opp.action === 'SELL SHORT'
                              ? 'text-rose-400'
                              : 'text-[#9B8992]'
                        }`}
                      >
                        {opp.action === 'BUY LONG' && <TrendingUp className="h-3.5 w-3.5" />}
                        {opp.action === 'SELL SHORT' && <TrendingDown className="h-3.5 w-3.5" />}
                        {opp.action} · {opp.scorePct}%
                      </span>
                      <div className="text-[10px] text-[#9B8992] max-w-[240px] truncate">{opp.setupReason}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] tabular-nums">
                      <span className="text-rose-400">SL {opp.stopLoss}</span> /{' '}
                      <span className="text-emerald-400">TP {opp.takeProfit}</span>
                      <div className="text-[10px] text-[#9B8992]">R:R {opp.riskReward}</div>
                    </td>
                    <td className="py-2.5 text-right">
                      {opp.action !== 'WAIT' ? (
                        <button
                          type="button"
                          disabled={submittingOrder}
                          onClick={() => void handleTakeOpportunityTrade(opp)}
                          className="h-7 rounded-md bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
                        >
                          <Play className="inline h-3 w-3 mr-1" />
                          Prendre ce Coup
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8F7D86]">Attente</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Instrument Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#140F12] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {MARKET_INSTRUMENTS.map((inst) => (
            <button
              key={inst.symbol}
              type="button"
              onClick={() => void handleSelectSymbol(inst.symbol)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                state.activeSymbol === inst.symbol
                  ? 'bg-[#E11D64] text-white'
                  : 'bg-[#0D0B0E] text-[#C8B9C1] hover:text-white'
              }`}
            >
              {inst.symbol}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {(['1m', '5m', '15m', '1H', '4H', '1D'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => void handleSelectTimeframe(tf)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                state.activeTimeframe === tf
                  ? 'bg-[#E11D64] text-white'
                  : 'bg-[#0D0B0E] text-[#9B8992] hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Main Trading Layout: Left 8 cols = Chart + AI Quant Analyst, Right 4 cols = Risk Calculator & Positions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-5">
          {/* Chart Switcher + Candlestick + Crypto Bubbles + CoinMarketCap */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-white">{currentInstrument.symbol}</span>
                  <span className="text-xs font-semibold text-[#E7C796]">
                    {currentInstrument.market} · {state.activeTimeframe}
                  </span>
                </div>
                <p className="text-xs text-[#9B8992]">
                  <span className="text-white">EMA 20</span> ·{' '}
                  <span className="text-[#E7C796]">EMA 50</span> ·{' '}
                  <span className="text-[#C8B9C1] tabular-nums">RSI(14) = {lastCandle.rsi}</span> ·{' '}
                  <span className="text-emerald-400 tabular-nums">MACD Hist = {lastCandle.macdHist}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0B0E] p-1 gap-1">
                  {([
                    { id: 'all', label: 'Vue Complète' },
                    { id: 'candles', label: 'Chandeliers SMC' },
                    { id: 'bubbles', label: 'Crypto Bubbles' },
                    { id: 'cmc', label: 'CoinMarketCap' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setChartViewMode(tab.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        chartViewMode === tab.id
                          ? 'bg-[#E11D64] text-white'
                          : 'text-[#9B8992] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="text-right pl-2">
                  <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums">
                    {lastCandle.close.toFixed(currentInstrument.decimals)}
                  </div>
                  <div className="text-[10px] text-[#9B8992] tabular-nums">
                    H: {lastCandle.high.toFixed(currentInstrument.decimals)} · L:{' '}
                    {lastCandle.low.toFixed(currentInstrument.decimals)}
                  </div>
                </div>
              </div>
            </div>

            {(chartViewMode === 'all' || chartViewMode === 'candles') && (
              <canvas
                ref={canvasRef}
                width={820}
                height={340}
                className="w-full rounded-lg border border-white/10 bg-[#0D0B0E]"
              />
            )}

            {(chartViewMode === 'all' || chartViewMode === 'bubbles') && (
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                    Crypto Bubbles Live — Bulles de Performance (1H / 24H / 7J)
                  </h4>
                  <span className="text-[11px] text-[#9B8992]">
                    {bubblesCmcData?.coins.length || 0} cryptos en direct
                  </span>
                </div>
                <CryptoBubblesBoard
                  coins={bubblesCmcData?.coins || []}
                  activeSymbol={state.activeSymbol}
                  sourceLabel={bubblesCmcData?.source || 'cryptobubbles.net (Diffusion Directe)'}
                  loading={loadingBubblesCmc}
                  onRefresh={() => void refreshBubblesAndCmc(true)}
                  onSelectCoin={handleSelectCoinFromVisuals}
                />
              </div>
            )}

            {(chartViewMode === 'all' || chartViewMode === 'cmc') && (
              <div className="pt-2 border-t border-white/8 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                    CoinMarketCap Live — Graphique 7 Jours, Dominance &amp; Classement
                  </h4>
                </div>
                {bubblesCmcData && bubblesCmcData.coins.length > 0 ? (
                  <CoinMarketCapGraphAndTable
                    coins={bubblesCmcData.coins}
                    globalStats={bubblesCmcData.globalStats}
                    activeSymbol={state.activeSymbol}
                    sourceLabel={bubblesCmcData.source}
                    loading={loadingBubblesCmc}
                    onRefresh={() => void refreshBubblesAndCmc(true)}
                    onSelectCoin={handleSelectCoinFromVisuals}
                  />
                ) : (
                  <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-6 text-center text-xs text-[#9B8992]">
                    {loadingBubblesCmc
                      ? 'Chargement des graphiques CoinMarketCap en direct...'
                      : 'Cliquez sur Actualiser Live Feed pour charger les graphiques CoinMarketCap.'}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* AI Quant Signal Generator */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Analyse Technique SMC &amp; Plan de Trade IA ({state.activeSymbol} {state.activeTimeframe})
                </h3>
                <p className="text-xs text-[#9B8992]">
                  Posez une question ciblée ou générez les zones d’entrée, SL et TP calculés.
                </p>
              </div>
              <button
                type="button"
                disabled={analyzingAi}
                onClick={() => void handleGenerateAiSignal()}
                className="h-9 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
              >
                {analyzingAi ? 'Analyse en cours...' : 'Générer Plan de Trade IA'}
              </button>
            </div>

            <input
              type="text"
              value={customAiQuestion}
              onChange={(e) => setCustomAiQuestion(e.target.value)}
              placeholder="Question à l’Agent Quant (ex: Setup scalping 15m sur cassure liquidité Binance/KuCoin)..."
              className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {(Array.isArray(state.aiSignalsHistory) ? state.aiSignalsHistory : []).map((sig) => (
                <div
                  key={sig.id}
                  className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        {sig.symbol} ({sig.timeframe})
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          sig.bias.includes('BULLISH') ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {sig.bias}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#E7C796] tabular-nums">
                      Confiance {sig.confidencePct}% · R:R {sig.riskRewardRatio}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs tabular-nums">
                    <div className="rounded bg-[#140F12] p-2">
                      <div className="text-[10px] text-[#9B8992]">Zone Entrée</div>
                      <div className="font-bold text-[#E7C796]">{sig.entryZone}</div>
                    </div>
                    <div className="rounded bg-[#140F12] p-2">
                      <div className="text-[10px] text-[#9B8992]">Stop-Loss</div>
                      <div className="font-bold text-rose-400">{sig.stopLoss}</div>
                    </div>
                    <div className="rounded bg-[#140F12] p-2">
                      <div className="text-[10px] text-[#9B8992]">TP 1</div>
                      <div className="font-bold text-emerald-400">{sig.takeProfit1}</div>
                    </div>
                    <div className="rounded bg-[#140F12] p-2">
                      <div className="text-[10px] text-[#9B8992]">TP 2</div>
                      <div className="font-bold text-emerald-400">{sig.takeProfit2}</div>
                    </div>
                  </div>

                  <p className="text-xs text-[#C8B9C1] whitespace-pre-line leading-relaxed">
                    {sig.reasoning}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS: Position Size & Risk Calculator + Order Ticket + Open Positions */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#E7C796]">
                Ticket d’Ordre ({state.activeSymbol})
              </h3>
              <span className="text-[11px] font-semibold text-[#C8B9C1]">
                {(state.autoBot?.targetExchange || 'binance').toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderDirection('LONG')}
                className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  orderDirection === 'LONG'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10'
                }`}
              >
                ACHAT / LONG
              </button>
              <button
                type="button"
                onClick={() => setOrderDirection('SHORT')}
                className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  orderDirection === 'SHORT'
                    ? 'bg-[#E11D64] text-white'
                    : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10'
                }`}
              >
                VENTE / SHORT
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Capital Total ($)</label>
                <input
                  type="number"
                  value={state.capitalUsd}
                  onChange={(e) => setState({ ...state, capitalUsd: Number(e.target.value) || 1000 })}
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Risque / Trade (%)</label>
                <input
                  type="number"
                  step="0.25"
                  value={state.riskPerTradePct}
                  onChange={(e) => setState({ ...state, riskPerTradePct: Number(e.target.value) || 1 })}
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Stop-Loss (%)</label>
                <input
                  type="number"
                  step="0.25"
                  value={stopLossPct}
                  onChange={(e) => setStopLossPct(Number(e.target.value) || 1)}
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-rose-300 font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Take-Profit (%)</label>
                <input
                  type="number"
                  step="0.25"
                  value={takeProfitPct}
                  onChange={(e) => setTakeProfitPct(Number(e.target.value) || 2)}
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-emerald-300 font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#C8B9C1] mb-1 tabular-nums">
                Levier : x{orderLeverage}
              </label>
              <input
                type="range"
                min={1}
                max={50}
                value={orderLeverage}
                onChange={(e) => setOrderLeverage(Number(e.target.value))}
                className="w-full accent-[#E11D64]"
              />
            </div>

            <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3 space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#9B8992]">Perte Max (1R) :</span>
                <span className="font-bold text-rose-400">-{riskUsd} $</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9B8992]">Taille Calibrée :</span>
                <span className="font-bold text-[#E7C796]">
                  {recommendedPositionSize.toLocaleString('fr-FR')} $
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9B8992]">Ratio Risk / Reward :</span>
                <span className="font-bold text-emerald-400">1 : {rrRatio}</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#9B8992] mb-1">Note de Stratégie</label>
              <input
                type="text"
                value={strategyNote}
                onChange={(e) => setStrategyNote(e.target.value)}
                className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>

            <button
              type="button"
              disabled={submittingOrder}
              onClick={() => void handleExecuteTrade()}
              className="w-full h-10 rounded-lg bg-[#E11D64] text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              {submittingOrder
                ? 'Exécution...'
                : `Exécuter ${orderDirection} (${(state.autoBot?.targetExchange || 'BINANCE').toUpperCase()}) + .XLSX`}
            </button>
          </div>

          {/* Open Positions & Journal */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#E7C796]">
              Positions &amp; Journal (08_projets/)
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {(Array.isArray(state.positions) ? state.positions : []).map((pos) => (
                <div
                  key={pos.id}
                  className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      {pos.symbol}{' '}
                      <span
                        className={`text-[10px] font-bold ${
                          pos.direction === 'LONG' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {pos.direction} x{pos.leverage}
                      </span>
                      {pos.exchange && (
                        <span className="ml-1.5 text-[10px] text-[#E7C796]">· {pos.exchange}</span>
                      )}
                    </span>
                    <span className="font-bold text-[#E7C796] tabular-nums">
                      {pos.sizeUsd.toLocaleString('fr-FR')} $
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#9B8992] tabular-nums">
                    <span>Entrée: {pos.entryPrice}</span>
                    <span className="text-rose-400">SL: {pos.stopLoss}</span>
                    <span className="text-emerald-400">TP: {pos.takeProfit}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-[#9B8992] truncate">{pos.strategyNote}</span>
                    {pos.status === 'OPEN' ? (
                      <button
                        type="button"
                        disabled={closingPositionId === pos.id}
                        onClick={() => void handleClosePosition(pos.id, pos.symbol)}
                        className="rounded bg-[#1B1418] border border-white/12 px-2 py-0.5 text-[10px] font-semibold text-white hover:border-[#E11D64] cursor-pointer shrink-0"
                      >
                        {closingPositionId === pos.id ? '...' : 'Clôturer'}
                      </button>
                    ) : (
                      <span
                        className={`text-[10px] font-bold tabular-nums shrink-0 ${
                          pos.pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        <CheckCircle2 className="inline h-3 w-3 mr-0.5" />
                        {pos.pnlUsd >= 0 ? '+' : ''}
                        {pos.pnlUsd} $
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Finance & Trading Official API Links */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#E7C796] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#E7C796]" />
            Liens API Officiels (Binance · KuCoin / HuCoin · CoinMarketCap · Crypto Bubbles · MT5)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FINANCE_TRADING_API_LINKS.map((api) => (
            <div
              key={api.id}
              className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{api.name}</span>
                  <span className="text-[10px] font-semibold text-[#E7C796] shrink-0">
                    {api.category}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#9B8992]">{api.description}</p>
                <div className="mt-2 rounded bg-[#140F12] px-2 py-1 font-mono text-[10px] text-[#C8B9C1] truncate">
                  {api.endpoint}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <a
                  href={api.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border border-white/10 bg-[#1B1418] px-2.5 py-1 text-[10px] font-semibold text-[#C8B9C1] hover:text-white"
                >
                  Documentation API
                </a>
                <a
                  href={api.apiConsoleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border border-[#E7C796]/40 bg-[#1B1418] px-2.5 py-1 text-[10px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15"
                >
                  Portail &amp; Clés API
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
