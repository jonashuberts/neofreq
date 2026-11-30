import React, { useState } from 'react';
import { useFreqtrade } from './hooks/useFreqtrade';
import { Header } from './components/Header';
import { HeroBalance } from './components/HeroBalance';
import { SparklineChart, Timeframe } from './components/SparklineChart';
import { prefetchMarketCandles, getCachedCandles, CandlePoint } from './services/marketApi';
import { calculatePortfolioMetrics } from './services/portfolioMetrics';
import { PositionCard } from './components/PositionCard';
import { CashAllocation } from './components/CashAllocation';
import { MetricsGrid } from './components/MetricsGrid';
import { TradeHistory } from './components/TradeHistory';
import { PositionDetailModal } from './components/PositionDetailModal';
import { PositionsListModal } from './components/PositionsListModal';
import { MetricsDetailModal } from './components/MetricsDetailModal';
import { AllocationDetailModal } from './components/AllocationDetailModal';
import { TradeHistoryModal } from './components/TradeHistoryModal';
import { SettingsModal } from './components/SettingsModal';
import { LandscapeNotice } from './components/LandscapeNotice';
import { FreqtradeTrade } from './types/freqtrade';
import { Play, ChevronRight, History } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';

const MainDashboard: React.FC = () => {
  const { t, language, formatCurrency, formatPercent } = useLanguage();
  const {
    config,
    updateConfig,
    toggleDemoMode,
    openTrades,
    balance,
    profit,
    daily,
    closedTrades,
    isConnected,
    isPolling,
    isLoading,
    lastSync,
    error,
    refresh,
  } = useFreqtrade();

  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [scrubbedValue, setScrubbedValue] = useState<number | null>(null);
  const [scrubbedDate, setScrubbedDate] = useState<string | null>(null);
  const [scrubbedProfitAbs, setScrubbedProfitAbs] = useState<number | null>(null);
  const [scrubbedProfitPct, setScrubbedProfitPct] = useState<number | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<FreqtradeTrade | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPositionsListOpen, setIsPositionsListOpen] = useState(false);
  const [isMetricsOpen, setIsMetricsOpen] = useState(false);
  const [isAllocationOpen, setIsAllocationOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [candlesVersion, setCandlesVersion] = useState(0);

  // Background prefetch: load 15m and 1H candles for all pairs into memory
  React.useEffect(() => {
    const allTrades = [...(closedTrades || []), ...(openTrades || [])];
    const pairs = Array.from(new Set(allTrades.map((t) => t.pair).filter(Boolean)));
    if (pairs.length === 0) return;

    prefetchMarketCandles(pairs).then(() => {
      setCandlesVersion((v) => v + 1);
    });
  }, [closedTrades, openTrades]);

  // Synchronous candles map from cache
  const candlesMap = React.useMemo(() => {
    const allTrades = [...(closedTrades || []), ...(openTrades || [])];
    const pairs = Array.from(new Set(allTrades.map((t) => t.pair).filter(Boolean)));
    const map: Record<string, CandlePoint[]> = {};
    const bar = timeframe === '1D' ? '15m' : timeframe === '1W' ? '1H' : timeframe === '1M' ? '4H' : '1D';
    for (const p of pairs) {
      const c = getCachedCandles(p, bar);
      if (c && c.length > 0) {
        map[p] = c;
      }
    }
    return map;
  }, [closedTrades, openTrades, timeframe, candlesVersion]);

  const currentTotalBalance = balance?.total ?? 0;
  const profitAbs =
    profit?.profit_all_fiat ?? openTrades.reduce((acc, t) => acc + (t.profit_abs || 0), 0);
  const profitPct =
    profit?.profit_all_percent ?? (openTrades.length > 0 ? openTrades[0].profit_pct : 0);

  // Unified, synchronous metrics & points for the active timeframe:
  // 100% synchronized baseline between HeroBalance and SparklineChart with zero lag
  const timeframeMetrics = React.useMemo(() => {
    return calculatePortfolioMetrics(
      timeframe,
      currentTotalBalance,
      closedTrades,
      openTrades,
      candlesMap,
      language,
      t.hero.today,
      daily
    );
  }, [timeframe, currentTotalBalance, closedTrades, openTrades, candlesMap, language, t.hero.today, daily]);

  const currentProfitAbs = timeframeMetrics.profitAbs;
  const currentProfitPct = timeframeMetrics.profitPct;
  const timeframeLabel = timeframeMetrics.timeframeLabel;

  // Breakdown for Allocation
  const eurCurrency = balance?.currencies.find(
    (c) => c.currency === 'EUR' || c.currency === balance?.stake
  );
  const freeCash = eurCurrency ? eurCurrency.free : 0;
  const cryptoCurrencies =
    balance?.currencies.filter(
      (c) => c.currency !== 'EUR' && c.currency !== balance?.stake
    ) || [];
  const cryptoTotal = cryptoCurrencies.reduce((sum, c) => sum + (c.est_stake || 0), 0);
  const cashPct = currentTotalBalance > 0 ? (freeCash / currentTotalBalance) * 100 : 0;
  const cryptoPct = currentTotalBalance > 0 ? (cryptoTotal / currentTotalBalance) * 100 : 0;

  // Clean error message so raw HTML dumps never appear
  const cleanErrorText = error
    ? error.includes('<!DOCTYPE') || error.length > 80
      ? t.common.offlineDesc
      : error
    : t.common.offlineDesc;

  return (
    <div className="fixed inset-0 lg:static lg:min-h-screen bg-black text-white flex flex-col items-center selection:bg-white selection:text-black overflow-hidden pt-[calc(env(safe-area-inset-top,0px)+10px)] lg:pt-0">
      {/* Landscape Orientation Notice for mobile smartphones */}
      <LandscapeNotice />

      <div className="w-full max-w-5xl flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Clean Header */}
        <Header
          isConnected={isConnected}
          isPolling={isPolling}
          config={config}
          lastSync={lastSync}
          onRefresh={refresh}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {/* Disconnected / Demo Banner */}
        {!isConnected && !isLoading && !config.demoMode && (
          <div className="mx-3 sm:mx-6 lg:mx-8 mt-2 p-2.5 sm:p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
            <div>
              <div className="text-xs font-medium text-white">{t.common.offlineTitle}</div>
              <div className="text-[10px] sm:text-[11px] text-tr-gray mt-0.5">{cleanErrorText}</div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => toggleDemoMode(true)}
                className="px-3 py-1 rounded-lg bg-white text-black font-medium text-xs hover:bg-white/90 transition-all flex items-center space-x-1.5"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{t.common.tryDemo}</span>
              </button>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 text-white font-normal text-xs transition-colors border border-white/10"
              >
                {t.common.settings}
              </button>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* MOBILE VIEWPORT (100% No-Scroll, Full-Height Apple-Style Single Screen) */}
        {/* ---------------------------------------------------- */}
        <div className="lg:hidden flex-1 flex flex-col justify-between px-4 pt-1 safe-bottom-dock overflow-hidden landscape:overflow-y-auto select-none min-h-0">
          {/* Top: Balance & Chart */}
          <div className="flex-1 flex flex-col min-h-0">
            <HeroBalance
              currentBalance={currentTotalBalance}
              currencySymbol={balance?.symbol || '€'}
              profitAbs={currentProfitAbs}
              profitPct={currentProfitPct}
              timeframeLabel={timeframeLabel}
              scrubbedValue={scrubbedValue}
              scrubbedDate={scrubbedDate}
              scrubbedProfitAbs={scrubbedProfitAbs}
              scrubbedProfitPct={scrubbedProfitPct}
            />

            <SparklineChart
              points={timeframeMetrics.points}
              timeframe={timeframe}
              onTimeframeChange={(tf) => {
                setTimeframe(tf);
                setScrubbedValue(null);
                setScrubbedDate(null);
                setScrubbedProfitAbs(null);
                setScrubbedProfitPct(null);
              }}
              onScrub={(val, date, pAbs, pPct) => {
                setScrubbedValue(val);
                setScrubbedDate(date);
                setScrubbedProfitAbs(pAbs ?? null);
                setScrubbedProfitPct(pPct ?? null);
              }}
            />
          </div>

          {/* Bottom Dock: Generous Card Stack with Harmonious Proportions & Native Spacing */}
          <div className="flex flex-col gap-2.5 shrink-0 pt-1">
            {/* Active Positions Card */}
            {openTrades.length === 0 ? (
              <div className="tr-card p-4 min-h-[80px] flex items-center justify-between">
                <span className="text-sm text-tr-gray">{t.positions.emptyTitle}</span>
                <span className="text-xs text-tr-gray/60 font-mono">
                  0 {t.positions.activeInMarket}
                </span>
              </div>
            ) : openTrades.length === 1 ? (
              <div
                onClick={() => setSelectedTrade(openTrades[0])}
                className="tr-card tr-card-interactive p-4 min-h-[92px] flex items-center justify-between cursor-pointer active:bg-white/[0.06]"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {(openTrades[0].base_currency || openTrades[0].pair.split('/')[0]).slice(0, 4)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-white truncate leading-snug">
                      {openTrades[0].pair}
                    </div>
                    <div className="text-xs text-tr-gray font-mono mt-0.5">
                      {formatCurrency(openTrades[0].stake_amount)} · {openTrades[0].leverage ? `${openTrades[0].leverage}x` : '1x'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2.5 shrink-0 pl-2">
                  <div className="text-right">
                    <div
                      className={`text-base font-mono font-semibold ${
                        openTrades[0].profit_pct >= 0 ? 'text-tr-green' : 'text-tr-red'
                      }`}
                    >
                      {openTrades[0].profit_pct >= 0 ? '+' : ''}
                      {openTrades[0].profit_pct.toFixed(2)}%
                    </div>
                    <div className="text-xs text-tr-gray font-mono mt-0.5">
                      {openTrades[0].profit_abs !== undefined ? `${openTrades[0].profit_abs >= 0 ? '+' : ''}${formatCurrency(openTrades[0].profit_abs)}` : ''}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-tr-gray shrink-0" />
                </div>
              </div>
            ) : (
              <div
                onClick={() => setIsPositionsListOpen(true)}
                className="tr-card tr-card-interactive p-4 min-h-[92px] flex items-center justify-between cursor-pointer active:bg-white/[0.06]"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="flex -space-x-2.5 overflow-hidden shrink-0">
                    {openTrades.slice(0, 3).map((trade) => {
                      const coin = trade.base_currency || trade.pair.split('/')[0];
                      return (
                        <div
                          key={trade.trade_id}
                          className="w-12 h-12 rounded-2xl bg-[#16181D] border border-white/20 flex items-center justify-center text-[11px] font-bold text-white tracking-tighter"
                        >
                          {coin.slice(0, 3)}
                        </div>
                      );
                    })}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-white leading-snug">
                      {openTrades.length} {t.positions.title}
                    </div>
                    <div className="text-xs text-tr-gray truncate font-mono mt-0.5">
                      {openTrades.map((t) => t.base_currency || t.pair.split('/')[0]).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2.5 shrink-0 pl-2">
                  <div className="text-right">
                    <div
                      className={`text-base font-mono font-semibold ${
                        profitAbs >= 0 ? 'text-tr-green' : 'text-tr-red'
                      }`}
                    >
                      {profitAbs >= 0 ? '+' : ''}
                      {profitPct.toFixed(2)}%
                    </div>
                    <div className="text-xs text-tr-gray font-mono mt-0.5">
                      {profitAbs !== 0 ? `${profitAbs >= 0 ? '+' : ''}${formatCurrency(profitAbs)}` : ''}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-tr-gray shrink-0" />
                </div>
              </div>
            )}

            {/* Quick Insights Row (2 Columns: Performance & Allocation) */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {/* Performance Tile */}
              <div
                onClick={() => setIsMetricsOpen(true)}
                className="tr-card tr-card-interactive p-4 cursor-pointer active:bg-white/[0.06] flex flex-col justify-between min-h-[118px]"
              >
                <div className="flex items-center justify-between text-tr-gray text-xs font-medium">
                  <span>{t.metrics.title}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-tr-gray/70" />
                </div>
                <div className="mt-2">
                  <div className="text-2xl font-bold font-mono text-white tracking-tight leading-none">
                    {profit ? formatPercent(profit.winrate * 100) : '—'}
                  </div>
                  <div className="text-xs text-tr-gray font-mono mt-1.5">
                    PF {profit?.profit_factor ? profit.profit_factor.toFixed(2) : '—'} · {profit?.trade_count ?? 0} Trades
                  </div>
                </div>
              </div>

              {/* Allocation Tile */}
              <div
                onClick={() => setIsAllocationOpen(true)}
                className="tr-card tr-card-interactive p-4 cursor-pointer active:bg-white/[0.06] flex flex-col justify-between min-h-[118px]"
              >
                <div className="flex items-center justify-between text-tr-gray text-xs font-medium">
                  <span>{t.allocation.title}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-tr-gray/70" />
                </div>
                <div className="mt-2">
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden flex mb-2.5">
                    <div
                      style={{ width: `${Math.max(1, Math.min(99, cryptoPct))}%` }}
                      className="h-full bg-white transition-all duration-300"
                    />
                    <div
                      style={{ width: `${Math.max(1, Math.min(99, cashPct))}%` }}
                      className="h-full bg-white/25 ml-0.5 transition-all duration-300"
                    />
                  </div>
                  <div className="text-xs text-white font-mono flex items-center justify-between">
                    <span className="font-medium truncate">{formatCurrency(freeCash)}</span>
                    <span className="text-tr-gray shrink-0">{cashPct.toFixed(0)}% Cash</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Trade History Compact Card */}
            <div
              onClick={() => setIsHistoryOpen(true)}
              className="tr-card tr-card-interactive p-4 min-h-[86px] flex items-center justify-between cursor-pointer active:bg-white/[0.06]"
            >
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-tr-gray shrink-0">
                  <History className="w-4 h-4 text-white/80" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-base font-semibold text-white block leading-snug">
                    {t.history.title}
                  </span>
                  <span className="text-xs text-tr-gray font-mono mt-0.5 block whitespace-nowrap">
                    {closedTrades.length === 0
                      ? t.history.emptyTitle
                      : `${closedTrades.length} ${t.history.entries}`}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-tr-gray shrink-0 ml-2" />
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* DESKTOP VIEWPORT (Dual-Column Full Master Layout) */}
        {/* ---------------------------------------------------- */}
        <main className="hidden lg:block flex-1 px-6 lg:px-8 py-6 w-full max-w-full">
          <div className="grid grid-cols-12 gap-8 items-start w-full min-w-0">
            {/* Left Column (Hero Balance, Sparkline Chart, Full Metrics Grid) */}
            <div className="col-span-7 flex flex-col space-y-4 w-full min-w-0">
              <HeroBalance
                currentBalance={currentTotalBalance}
                currencySymbol={balance?.symbol || '€'}
                profitAbs={currentProfitAbs}
                profitPct={currentProfitPct}
                timeframeLabel={timeframeLabel}
                scrubbedValue={scrubbedValue}
                scrubbedDate={scrubbedDate}
                scrubbedProfitAbs={scrubbedProfitAbs}
                scrubbedProfitPct={scrubbedProfitPct}
              />

              <SparklineChart
                points={timeframeMetrics.points}
                timeframe={timeframe}
                onTimeframeChange={(tf) => {
                  setTimeframe(tf);
                  setScrubbedValue(null);
                  setScrubbedDate(null);
                  setScrubbedProfitAbs(null);
                  setScrubbedProfitPct(null);
                }}
                onScrub={(val, date, pAbs, pPct) => {
                  setScrubbedValue(val);
                  setScrubbedDate(date);
                  setScrubbedProfitAbs(pAbs ?? null);
                  setScrubbedProfitPct(pPct ?? null);
                }}
              />

              <MetricsGrid profit={profit} />
            </div>

            {/* Right Column (Open Positions, Cash Allocation, Trade History) */}
            <div className="col-span-5 flex flex-col space-y-5 w-full min-w-0">
              {/* Active Positions */}
              <div>
                <div className="flex items-center justify-between px-0.5 mb-2">
                  <h3 className="text-sm font-medium text-white">
                    {t.positions.title}
                  </h3>
                  <span className="text-[11px] text-tr-gray font-normal">
                    {openTrades.length} {t.positions.activeInMarket.toLowerCase()}
                  </span>
                </div>

                {openTrades.length === 0 ? (
                  <div className="tr-card p-6 text-center">
                    <div className="text-xs font-medium text-white">{t.positions.emptyTitle}</div>
                    <div className="text-[11px] text-tr-gray mt-1 max-w-xs mx-auto">
                      {t.positions.emptyDesc}
                    </div>
                  </div>
                ) : (
                  <div className="tr-card p-2 divide-y divide-white/[0.04]">
                    {openTrades.map((trade) => (
                      <PositionCard
                        key={trade.trade_id}
                        trade={trade}
                        onSelect={(t) => setSelectedTrade(t)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Cash vs Crypto Allocation */}
              <CashAllocation balance={balance} />

              {/* Closed Trades History */}
              <TradeHistory trades={closedTrades} onSelectTrade={(trade) => setSelectedTrade(trade)} />
            </div>
          </div>

          <footer className="mt-8 text-center text-[11px] text-tr-gray/40 font-mono border-t border-white/[0.04] pt-4">
            NeoFreq
          </footer>
        </main>

        {/* ---------------------------------------------------- */}
        {/* Modals & Detail Sheets */}
        {/* ---------------------------------------------------- */}
        <PositionsListModal
          isOpen={isPositionsListOpen}
          trades={openTrades}
          onClose={() => setIsPositionsListOpen(false)}
          onSelectTrade={(trade) => {
            setSelectedTrade(trade);
          }}
        />

        <MetricsDetailModal
          isOpen={isMetricsOpen}
          profit={profit}
          onClose={() => setIsMetricsOpen(false)}
        />

        <AllocationDetailModal
          isOpen={isAllocationOpen}
          balance={balance}
          onClose={() => setIsAllocationOpen(false)}
        />

        <TradeHistoryModal
          isOpen={isHistoryOpen}
          trades={closedTrades}
          onClose={() => setIsHistoryOpen(false)}
          onSelectTrade={(trade) => {
            setSelectedTrade(trade);
          }}
        />

        <PositionDetailModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} />

        <SettingsModal
          isOpen={isSettingsOpen}
          currentConfig={config}
          onClose={() => setIsSettingsOpen(false)}
          onSave={updateConfig}
        />
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <MainDashboard />
    </LanguageProvider>
  );
};
