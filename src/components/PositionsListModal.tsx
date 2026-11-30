import React from 'react';
import { FreqtradeTrade } from '../types/freqtrade';
import { PositionCard } from './PositionCard';
import { useLanguage } from '../i18n/LanguageContext';
import { NativeSheet } from './NativeSheet';

interface PositionsListModalProps {
  isOpen: boolean;
  trades: FreqtradeTrade[];
  onClose: () => void;
  onSelectTrade: (trade: FreqtradeTrade) => void;
}

export const PositionsListModal: React.FC<PositionsListModalProps> = ({
  isOpen,
  trades,
  onClose,
  onSelectTrade,
}) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <NativeSheet
      isOpen={isOpen}
      onClose={onClose}
      header={
        <div>
          <span className="text-[11px] text-tr-gray font-normal block mb-0.5">
            {trades.length} {t.positions.activeInMarket.toLowerCase()}
          </span>
          <h3 className="text-base sm:text-lg font-semibold text-white">{t.positions.allPositions}</h3>
        </div>
      }
    >
      <div className="py-2 divide-y divide-white/[0.04]">
        {trades.map((trade) => (
          <PositionCard
            key={trade.trade_id}
            trade={trade}
            onSelect={(t) => {
              onSelectTrade(t);
            }}
          />
        ))}
      </div>
    </NativeSheet>
  );
};
