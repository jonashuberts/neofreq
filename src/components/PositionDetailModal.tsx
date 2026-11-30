import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FreqtradeTrade } from '../types/freqtrade';
import { useLanguage } from '../i18n/LanguageContext';
import { NativeSheet } from './NativeSheet';

interface PositionDetailModalProps {
  trade: FreqtradeTrade | null;
  onClose: () => void;
}

export const PositionDetailModal: React.FC<PositionDetailModalProps> = ({ trade, onClose }) => {
  const { t, formatCurrency, formatPercent, formatDate, language } = useLanguage();

  if (!trade) return null;

  const isClosed = !trade.is_open && (trade.close_date != null || trade.close_rate != null);
  const profitAbs = isClosed ? (trade.close_profit_abs ?? trade.profit_abs ?? 0) : (trade.profit_abs ?? 0);
  const profitPct = isClosed ? (trade.close_profit_pct ?? trade.profit_pct ?? 0) : (trade.profit_pct ?? 0);
  const isProfit = profitAbs >= 0;
  const sign = isProfit ? '+' : '';
  const effectiveRate = isClosed
    ? (trade.close_rate ?? trade.open_rate)
    : (trade.current_rate ?? trade.open_rate);

  const fmtProfitAbs = `${sign}${formatCurrency(profitAbs)}`;
  const fmtProfitPct = `${sign}${formatPercent(profitPct)}`;
  const positionValue = formatCurrency(trade.amount * effectiveRate);

  const baseCurrency = trade.base_currency || trade.pair.split('/')[0];

  return (
    <NativeSheet
      isOpen={!!trade}
      onClose={onClose}
      zIndexClass="z-[60]"
      header={
        <div>
          <span className="text-[11px] text-tr-gray font-normal block mb-0.5">
            {isClosed ? t.positions.tradeDetails : t.positions.positionDetails} #{trade.trade_id}
          </span>
          <h3 className="text-base sm:text-lg font-semibold text-white flex items-center space-x-2">
            <span>{baseCurrency} / {trade.pair.split('/')[1] || 'EUR'}</span>
            {trade.is_short && (
              <span className="text-[10px] bg-white/10 text-white/80 px-1.5 py-0.5 rounded font-mono">
                {t.positions.short}
              </span>
            )}
          </h3>
        </div>
      }
    >
      {/* Hero PnL Highlight Card - Flat Neobroker Style */}
      <div className="mt-3 p-3.5 rounded-2xl tr-card flex items-center justify-between">
          <div>
            <div className="text-xs text-tr-gray font-normal">
              {isClosed ? t.positions.exitValue : t.hero.totalValue}
            </div>
            <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-0.5 tracking-tight">{positionValue}</div>
            <div className="text-xs text-tr-gray font-mono mt-0.5">
              {trade.amount} {baseCurrency}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-tr-gray font-normal">
              {isClosed ? t.positions.realizedPnL : t.positions.unrealizedPnL}
            </div>
            <div className={`text-lg sm:text-xl font-bold font-mono mt-0.5 tracking-tight ${isProfit ? 'text-tr-green' : 'text-tr-red'}`}>
              {fmtProfitAbs}
            </div>
            <div className="mt-0.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-semibold ${
                  isProfit
                    ? 'bg-tr-green/15 text-tr-green border border-tr-green/30'
                    : 'bg-tr-red/15 text-tr-red border border-tr-red/30'
                }`}
              >
                {fmtProfitPct}
              </span>
            </div>
          </div>
        </div>

        {/* 2x2 Core Metrics Grid (Replaces flat receipt list) */}
        <div className="grid grid-cols-2 gap-2 my-2.5">
          {/* Buy Price */}
          <div className="tr-card p-2.5 sm:p-3 rounded-xl">
            <span className="text-xs text-tr-gray font-normal block">{t.positions.buyPrice}</span>
            <span className="text-sm sm:text-base font-bold font-mono text-white tracking-tight mt-0.5 block">
              {formatCurrency(trade.open_rate)}
            </span>
          </div>

          {/* Current / Sell Price */}
          <div className="tr-card p-2.5 sm:p-3 rounded-xl">
            <span className="text-xs text-tr-gray font-normal block">
              {isClosed ? t.positions.sellPrice : t.positions.currentPrice}
            </span>
            <span className="text-sm sm:text-base font-bold font-mono text-white tracking-tight mt-0.5 block">
              {formatCurrency(effectiveRate)}
            </span>
          </div>

          {/* Invested Stake */}
          <div className="tr-card p-2.5 sm:p-3 rounded-xl flex flex-col justify-between">
            <span className="text-xs text-tr-gray font-normal block">{t.positions.invested}</span>
            <div className="mt-0.5">
              <span className="text-sm sm:text-base font-bold font-mono text-white tracking-tight whitespace-nowrap block">
                {formatCurrency(trade.stake_amount)}
              </span>
              {trade.amount ? (
                <span className="text-[10px] text-tr-gray/70 font-mono font-normal block mt-0.5 whitespace-nowrap">
                  {trade.amount} {baseCurrency}
                </span>
              ) : null}
            </div>
          </div>

          {/* Stop-Loss (open) or Exit Reason (closed) */}
          {isClosed ? (
            <div className="tr-card p-2.5 sm:p-3 rounded-xl flex flex-col justify-between">
              <span className="text-xs text-tr-gray font-normal block">{t.positions.exitReason}</span>
              <span className="text-xs sm:text-sm font-bold font-mono text-white tracking-tight mt-1 uppercase break-words">
                {trade.exit_reason ? trade.exit_reason.replaceAll('_', ' ') : '—'}
              </span>
            </div>
          ) : (
            <div className="tr-card p-2.5 sm:p-3 rounded-xl flex flex-col justify-between">
              <span className="text-xs text-tr-gray font-normal block">Stop-Loss</span>
              {trade.stop_loss_abs ? (
                <div className="mt-0.5">
                  <span className="text-sm sm:text-base font-bold font-mono text-white tracking-tight whitespace-nowrap block">
                    {formatCurrency(trade.stop_loss_abs)}
                  </span>
                  {effectiveRate > 0 && (
                    <span className="text-[10px] text-tr-red font-mono font-medium block mt-0.5 whitespace-nowrap">
                      -{formatPercent(((effectiveRate - trade.stop_loss_abs) / effectiveRate) * 100)}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-sm sm:text-base font-mono text-tr-gray mt-0.5 block">—</span>
              )}
            </div>
          )}
        </div>

        {/* Strategy & Bot Execution Group Card */}
        <div className="tr-card p-3 rounded-xl space-y-1 my-2.5 text-xs">
          <div className="text-[10px] font-semibold text-white/60 uppercase tracking-wider mb-1">
            {language === 'de' ? 'Bot- & Handelsdaten' : 'Bot & Execution Details'}
          </div>

          <div className="flex items-center justify-between py-1 border-b border-white/[0.04]">
            <span className="text-tr-gray font-normal shrink-0 pr-3">{t.positions.strategy}</span>
            <div className="flex items-center space-x-1.5 min-w-0">
              <span className="font-mono text-white font-medium truncate">{trade.strategy || 'N/A'}</span>
              {trade.enter_tag && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/80 font-mono shrink-0">
                  {trade.enter_tag}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-white/[0.04]">
            <span className="text-tr-gray font-normal">{t.positions.leverage}</span>
            <span className="font-mono text-white">
              {trade.leverage ? `${trade.leverage}x (${trade.is_short ? 'Short' : 'Long'})` : '1x (Spot)'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-white/[0.04]">
            <span className="text-tr-gray font-normal">{t.positions.exchange}</span>
            <span className="font-mono text-white font-medium uppercase px-1.5 py-0.5 rounded bg-white/[0.06]">
              {trade.exchange || 'OKX'}
            </span>
          </div>

          {trade.min_rate && trade.max_rate && (
            <div className="flex items-center justify-between py-1 border-b border-white/[0.04]">
              <span className="text-tr-gray font-normal">{t.positions.minMax}</span>
              <span className="font-mono text-white/80">
                {formatCurrency(trade.min_rate)} – {formatCurrency(trade.max_rate)}
              </span>
            </div>
          )}

          <div className={`flex items-center justify-between py-1 ${isClosed && trade.close_date ? 'border-b border-white/[0.04]' : ''}`}>
            <span className="text-tr-gray font-normal">{t.positions.openedAt}</span>
            <span className="font-mono text-white/80">{formatDate(trade.open_date)}</span>
          </div>

          {isClosed && trade.close_date && (
            <div className="flex items-center justify-between py-1">
              <span className="text-tr-gray font-normal">{t.positions.closedAt}</span>
              <span className="font-mono text-white/80">{formatDate(trade.close_date)}</span>
            </div>
          )}
        </div>

        {/* Executed Orders */}
        {trade.orders && trade.orders.length > 0 && (
          <div className="pt-2.5 border-t border-white/[0.08]">
            <span className="text-[11px] text-tr-gray font-normal block mb-1.5">
              {t.positions.executedOrders}
            </span>
            <div className="space-y-1.5">
              {trade.orders.map((order, idx) => (
                <div
                  key={order.order_id || idx}
                  className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/[0.04] text-xs font-mono"
                >
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-tr-green shrink-0" />
                    <div>
                      <span className="uppercase text-white font-medium">{order.ft_order_side} {order.order_type}</span>
                      <div className="text-[10px] text-tr-gray">{order.amount} @ {formatCurrency(order.safe_price)}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-white">{formatCurrency(order.cost)}</span>
                    <div className="text-[9px] text-white/50 uppercase">{order.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
    </NativeSheet>
  );
};
