import React from 'react';
import { ArrowUpRight, ArrowDownRight, ChevronRight } from 'lucide-react';
import { FreqtradeTrade } from '../types/freqtrade';
import { useLanguage } from '../i18n/LanguageContext';
import { NativeSheet } from './NativeSheet';

interface TradeHistoryModalProps {
  isOpen: boolean;
  trades: FreqtradeTrade[];
  onClose: () => void;
  onSelectTrade?: (trade: FreqtradeTrade) => void;
}

export const TradeHistoryModal: React.FC<TradeHistoryModalProps> = ({
  isOpen,
  trades,
  onClose,
  onSelectTrade,
}) => {
  const { t, formatCurrency, formatPercent, formatDate } = useLanguage();

  const sortedTrades = React.useMemo(() => {
    return [...trades].sort((a, b) => {
      const tsA = a.close_timestamp ?? (a.close_date ? new Date(a.close_date.replace(' ', 'T') + 'Z').getTime() : 0);
      const tsB = b.close_timestamp ?? (b.close_date ? new Date(b.close_date.replace(' ', 'T') + 'Z').getTime() : 0);
      if (tsB !== tsA) return tsB - tsA;
      return (b.trade_id || 0) - (a.trade_id || 0);
    });
  }, [trades]);

  if (!isOpen) return null;

  return (
    <NativeSheet
      isOpen={isOpen}
      onClose={onClose}
      header={
        <div>
          <span className="text-[11px] text-tr-gray font-normal block mb-0.5">
            {sortedTrades.length} {t.history.entries}
          </span>
          <h3 className="text-base sm:text-lg font-semibold text-white">{t.history.title}</h3>
        </div>
      }
    >
      {/* Content list */}
      {sortedTrades.length === 0 ? (
        <div className="py-8 text-center">
          <div className="text-xs font-medium text-white">{t.history.emptyTitle}</div>
          <div className="text-[11px] text-tr-gray max-w-xs mx-auto mt-1">
            {t.history.emptyDesc}
          </div>
        </div>
      ) : (
        <div className="py-2 divide-y divide-white/[0.04]">
            {sortedTrades.map((trade) => {
              const profit = trade.close_profit_abs ?? trade.profit_abs ?? 0;
              const profitPct = trade.close_profit_pct ?? trade.profit_pct ?? 0;
              const isWin = profit >= 0;
              const sign = isWin ? '+' : '';
              const dateStr = trade.close_date ? formatDate(trade.close_date) : t.history.recently;
              const baseCurrency = trade.pair.split('/')[0];

              return (
                <div
                  key={trade.trade_id}
                  onClick={() => onSelectTrade?.(trade)}
                  className={`p-2.5 rounded-xl hover:bg-white/[0.03] active:bg-white/[0.06] flex items-center justify-between transition-colors ${
                    onSelectTrade ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1 pr-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        isWin
                          ? 'bg-tr-green/10 border-tr-green/20 text-tr-green'
                          : 'bg-tr-red/10 border-tr-red/20 text-tr-red'
                      }`}
                    >
                      {isWin ? (
                        <ArrowUpRight className="w-4 h-4 stroke-[2]" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 stroke-[2]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5 truncate">
                        <span className="text-xs sm:text-sm font-medium text-white tracking-tight truncate">
                          {baseCurrency}
                        </span>
                        {trade.exit_reason && (
                          <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-tr-gray shrink-0">
                            {trade.exit_reason.replaceAll('_', ' ')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-tr-gray font-mono truncate mt-0.5">
                        {dateStr}
                        {trade.strategy ? ` · ${trade.strategy}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <div className="text-right">
                      <div
                        className={`text-xs sm:text-sm font-mono font-medium ${
                          isWin ? 'text-tr-green' : 'text-tr-red'
                        }`}
                      >
                        {sign}
                        {formatCurrency(profit)}
                      </div>
                      <div className="text-[11px] text-tr-gray font-mono">
                        {isWin ? '+' : '-'}{formatPercent(Math.abs(profitPct))}
                      </div>
                    </div>
                    {onSelectTrade && <ChevronRight className="w-3.5 h-3.5 text-tr-gray/60 shrink-0" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </NativeSheet>
  );
};
