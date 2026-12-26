import React from 'react';
import { Check, Loader2 } from 'lucide-react';

/**
 * Compact, theme-aware backend connection status pill for auth screens.
 * Matches CodeFolio's Groww-inspired green-and-white / dark-surface palette.
 */
const ServerStatusIndicator = ({ status = 'checking' }) => {
  if (status === 'connected') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent transition-all duration-300"
      >
        <span className="relative flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-accent text-white server-check-pop">
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
        <span className="truncate">Server connected · Ready to sign in</span>
      </div>
    );
  }

  if (status === 'disconnected') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-danger/25 bg-danger/10 px-2.5 py-1 text-[11px] font-medium text-danger transition-all duration-300"
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
        </span>
        <span className="truncate">Server unavailable · Retrying...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-2.5 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary transition-all duration-300"
    >
      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-accent" />
      <span className="truncate">Connecting to server...</span>
    </div>
  );
};

export default ServerStatusIndicator;
