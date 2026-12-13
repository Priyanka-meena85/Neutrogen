'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
}

/** Compact "Install app" pill. Hidden when already installed or unsupported. */
export default function InstallAppButton({ className = '' }) {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(isStandalone());
  const [showIosHint, setShowIosHint] = useState(false);
  const ios = isIos();

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;
  if (!deferred && !ios) return null;

  const handleClick = async () => {
    if (deferred) {
      deferred.prompt();
      try {
        await deferred.userChoice;
      } catch {
        // ignore dismissed prompt
      }
      setDeferred(null);
      return;
    }
    setShowIosHint(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold-gradient px-4 py-2 text-xs font-extrabold text-forest-dark shadow-soft ring-1 ring-white/30 transition hover:brightness-110 ${className}`}
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>

      {showIosHint && (
        <div role="dialog" aria-label="Install on iPhone or iPad" className="fixed inset-x-3 bottom-3 z-[70] rounded-2xl border border-harvest/40 bg-forest-dark p-4 text-cream shadow-elevated sm:inset-x-auto sm:right-4 sm:w-80">
          <button type="button" aria-label="Close" onClick={() => setShowIosHint(false)} className="absolute right-3 top-3 text-cream/70 hover:text-white">
            <X className="h-4 w-4" />
          </button>
          <div className="font-heading text-sm font-extrabold text-harvest">Install NutraGen on your device</div>
          <p className="mt-1.5 text-xs leading-relaxed">
            Tap <Share className="mx-0.5 inline h-3.5 w-3.5" /> <strong>Share</strong>, then choose <strong>Add to Home Screen</strong> to open the app full-screen.
          </p>
        </div>
      )}
    </>
  );
}
