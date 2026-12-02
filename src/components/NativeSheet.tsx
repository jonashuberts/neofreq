import React, { useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';

interface NativeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  zIndexClass?: string;
  header: React.ReactNode;
  children: React.ReactNode;
}

export const NativeSheet: React.FC<NativeSheetProps> = ({
  isOpen,
  onClose,
  zIndexClass = 'z-50',
  header,
  children,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  const dragRef = useRef({
    active: false,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    currentY: 0,
    velocityY: 0,
  });

  const dismissWithAnimation = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

    if (sheet && isMobile) {
      sheet.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)';
      sheet.style.transform = 'translateY(105%)';
    }
    if (backdrop) {
      backdrop.style.transition = 'opacity 0.2s ease';
      backdrop.style.opacity = '0';
    }

    window.setTimeout(() => {
      closingRef.current = false;
      onClose();
    }, isMobile ? 190 : 120);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      closingRef.current = false;
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissWithAnimation();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dismissWithAnimation]);

  if (!isOpen) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only enable drag-to-dismiss on mobile viewports (< 640px)
    if (window.innerWidth >= 640) return;
    // Ignore clicks on interactive buttons inside header
    if ((e.target as HTMLElement).closest('button')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    dragRef.current = {
      active: true,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: now,
      currentY: 0,
      velocityY: 0,
    };

    if (sheetRef.current) {
      sheetRef.current.style.animation = 'none';
      sheetRef.current.style.transition = 'none';
    }
    if (backdropRef.current) {
      backdropRef.current.style.transition = 'none';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityY = ((e.clientY - drag.lastY) / dt) * 1000;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const rawDelta = e.clientY - drag.startY;
    // Subtle rubber-band resistance when pulling upward, 1:1 tracking downward
    const offsetY = rawDelta < 0 ? Math.max(-24, rawDelta * 0.16) : rawDelta;
    drag.currentY = offsetY;

    if (sheetRef.current) {
      sheetRef.current.style.transform = `translateY(${offsetY}px)`;
    }
    if (backdropRef.current && offsetY >= 0) {
      const progress = Math.min(1, offsetY / 340);
      backdropRef.current.style.opacity = String(1 - progress * 0.75);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }

    // Apple Fluid Interfaces momentum projection
    const projectedY = drag.currentY + (drag.velocityY / 1000) * (0.992 / (1 - 0.992));
    const shouldDismiss =
      drag.currentY > 110 ||
      (drag.velocityY > 450 && drag.currentY > 24) ||
      projectedY > 190;

    if (shouldDismiss) {
      dismissWithAnimation();
    } else {
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'transform 0.28s cubic-bezier(0.32, 0.72, 0, 1)';
        sheetRef.current.style.transform = 'translateY(0px)';
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = 'opacity 0.24s ease';
        backdropRef.current.style.opacity = '1';
      }
    }
  };

  return (
    <div className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center sm:p-4`}>
      {/* Dimmed Backdrop */}
      <div
        ref={backdropRef}
        onClick={dismissWithAnimation}
        className="absolute inset-0 bg-black/75 backdrop-blur-md ios-backdrop"
      />

      {/* Native iOS Full-Height OLED Sheet (mobile) / Centered Dialog (desktop) */}
      <div
        ref={sheetRef}
        className="relative w-full sm:max-w-md bg-black sm:bg-[#0E0F12] border-t sm:border border-white/[0.12] rounded-t-[28px] sm:rounded-2xl px-4 pt-2 sm:p-5 shadow-2xl shadow-black/90 z-10 h-[calc(100dvh-env(safe-area-inset-top,0px)-8px)] sm:h-auto sm:max-h-[88vh] flex flex-col ios-sheet will-change-transform"
      >
        {/* Interactive Drag Handle + Pinned Header */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing sm:cursor-default"
        >
          {/* Mobile-only iOS Grabber Pill (no redundant X button on mobile) */}
          <div className="sm:hidden flex justify-center pt-0.5 pb-2.5">
            <div className="w-10 h-1 rounded-full bg-white/25" />
          </div>

          {/* Header Content + Desktop-only X Close Button */}
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="min-w-0 flex-1 pr-2">{header}</div>

            <button
              type="button"
              onClick={dismissWithAnimation}
              aria-label="Close"
              className="hidden sm:flex p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 text-white/70 hover:text-white transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto no-scrollbar flex-1 min-h-0">
          {children}
        </div>
      </div>
    </div>
  );
};
