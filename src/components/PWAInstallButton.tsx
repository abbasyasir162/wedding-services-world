import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onInstallAccepted?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onInstallAccepted }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={async () => {
          const accepted = await install();
          if (accepted && onInstallAccepted) onInstallAccepted();
        }}
        className="min-h-[40px] px-3.5 py-2 bg-[#FFD700] hover:bg-[#F4C400] text-[#5C0000] text-xs sm:text-sm font-extrabold rounded-lg shadow-sm border border-[#8B0000]/30 active:scale-[0.98] transition-all whitespace-nowrap"
      >
        📲 Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[40px] px-3 py-2 bg-[#FFD700] hover:bg-[#F4C400] text-[#5C0000] text-xs sm:text-sm font-extrabold rounded-lg shadow-sm border border-[#8B0000]/30 whitespace-nowrap"
        >
          📲 Install (iPhone)
        </button>
        {showGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm bg-white border-2 border-[#FFD700] rounded-2xl p-5 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-black text-[#8B0000]">
                📲 Install App on iPhone
              </h3>
              <p className="text-sm text-[#3F2A1D] leading-relaxed">
                1. Tap the <strong>Share</strong> button at the bottom of Safari.
                <br />
                2. Select <strong>Add to Home Screen</strong>.
                <br />
                3. Tap <strong>Add</strong> at the top — the app will appear on your home screen!
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] bg-[#8B0000] text-[#FFD700] font-bold text-sm rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

interface OfflineIndicatorProps {
  offlineText?: string;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  offlineText = 'Offline Mode — Showing saved contacts',
}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-3 z-40 max-w-[calc(100vw-24px)] flex items-center gap-2 rounded-lg bg-[#2A1810] border border-[#FFD700] px-3 py-1.5 text-xs font-bold text-[#FFD700] shadow-lg"
    >
      <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
      {offlineText}
    </div>
  );
};
