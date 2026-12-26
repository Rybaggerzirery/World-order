import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`btn-tactile flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
          isInstallable
            ? 'bg-[#176649] text-white hover:bg-[#12523B]'
            : 'border border-[#E0DBD0] bg-[#F6F5F0] text-[#17212E] hover:border-[#C9821E] hover:bg-[#FDF8EF]'
        }`}
        title={isInstallable ? 'Install Wayfare app on your device' : 'How to install on Android or iPhone'}
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 text-[#176649]" />
        )}
        <span className="hidden sm:inline">{isInstallable ? 'Install App' : 'Android App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212E]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="animate-panel-in w-full max-w-md rounded-2xl border border-[#E0DBD0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Wayfare icon"
                  className="h-12 w-12 rounded-xl border border-[#E0DBD0]"
                />
                <div>
                  <h2
                    id="install-guide-title"
                    className="font-display text-lg font-semibold text-[#17212E]"
                  >
                    {isIOS ? 'Install on iPhone / iPad' : 'Install as an Android Game'}
                  </h2>
                  <p className="text-xs text-[#5A6472]">
                    Offline-ready app with home screen icon
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5A6472] hover:bg-[#EFECE4] hover:text-[#17212E]"
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#17212E]">
                <li className="rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-3.5 py-2.5">
                  <span className="font-semibold">1.</span> Open this game in <strong>Safari</strong>.
                </li>
                <li className="rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-3.5 py-2.5">
                  <span className="font-semibold">2.</span> Tap the <strong>Share</strong> icon in the toolbar.
                </li>
                <li className="rounded-lg border border-[#E0DBD0] bg-[#F6F5F0] px-3.5 py-2.5">
                  <span className="font-semibold">3.</span> Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#17212E]">
                <div className="rounded-xl border border-[#E0DBD0] bg-[#F6F5F0] p-3.5">
                  <div className="font-semibold text-[#176649]">Option 1: Install Right Away (Free)</div>
                  <p className="mt-1 text-[#5A6472]">
                    Publish this app to get your public link, open it in <strong>Chrome on Android</strong>, then tap the menu (<strong>⋮</strong>) and choose <strong>Add to Home screen / Install app</strong>. It launches fullscreen and works offline.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E0DBD0] bg-[#F6F5F0] p-3.5">
                  <div className="font-semibold text-[#17212E]">Option 2: Google Play Store (.apk / .aab)</div>
                  <p className="mt-1 text-[#5A6472]">
                    Once published, enter your live URL into <strong>PWABuilder</strong> (uses Bubblewrap) or export to GitHub and wrap with <strong>Capacitor Android</strong> to generate a signed <strong>.aab</strong> package for Google Play Console.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-tactile mt-5 w-full rounded-xl bg-[#17212E] py-2.5 text-sm font-medium text-white hover:bg-[#243245]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#C9821E] px-3 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5" />
      Offline Mode — Saved progress &amp; cached assets active
    </div>
  );
}
