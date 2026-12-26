import React, { useState, useEffect } from 'react';
import { CheckCircle2, RefreshCw, X, ShieldCheck } from 'lucide-react';
import { getDiscoveryStatus, connectPlatform, completeOnboarding } from '../../api/sync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const PlatformLogo = ({ platform }) => {
  if (platform === 'leetcode') {
    return (
      <svg className="w-5 h-5 text-[#E6A23C]" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 4.818 3.551 5.973 5.973 0 0 0 3.324-.766l5.882-4.148a1.378 1.378 0 0 0 .438-.961 1.378 1.378 0 0 0-.438-.962L10.37 8.07l4.074-4.36A1.374 1.374 0 0 0 13.483 0zm-2.88 8.877l4.364 4.364-4.819 3.398a3.178 3.178 0 0 1-1.77.408 3.16 3.16 0 0 1-2.568-1.892 3.11 3.11 0 0 1-.186-.542 2.946 2.946 0 0 1-.033-1.258 2.808 2.808 0 0 1 .644-1.121l4.368-3.357zM19.98 12.012a1.374 1.374 0 0 0-.961.438l-2.073 2.073a1.378 1.378 0 0 0 1.95 1.95l2.073-2.073a1.374 1.374 0 0 0-.989-2.388z" />
      </svg>
    );
  }
  if (platform === 'codeforces') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <rect x="1.5" y="9" width="5" height="13" rx="1.5" fill="#FFC107" />
        <rect x="9.5" y="3" width="5" height="19" rx="1.5" fill="#2196F3" />
        <rect x="17.5" y="6.5" width="5" height="15.5" rx="1.5" fill="#F44336" />
      </svg>
    );
  }
  if (platform === 'gfg') {
    return (
      <span className="text-xs font-bold text-[#00A878] font-mono">GFG</span>
    );
  }
  return <span className="text-xs font-bold text-text-secondary font-mono">CC</span>;
};

const PlatformOnboardingModal = () => {
  const { user, isAuthenticated, updateUser } = useAuth();
  const toast = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [platforms, setPlatforms] = useState([]);
  const [inputs, setInputs] = useState({});
  const [skippedIds, setSkippedIds] = useState(() => new Set());
  const [connecting, setConnecting] = useState({});
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setIsOpen(false);
      return;
    }
    if (user.onboardingCompleted === true) {
      setIsOpen(false);
      return;
    }

    let cancelled = false;
    getDiscoveryStatus()
      .then((res) => {
        if (cancelled || !res?.success) return;
        if (res.data.onboardingCompleted) {
          updateUser({ onboardingCompleted: true });
          return;
        }
        setPlatforms(res.data.platforms || []);
        setIsOpen(true);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id, user?.onboardingCompleted]);

  if (!isOpen) return null;

  const handleConnect = async (platform) => {
    const val = (inputs[platform] || '').trim();
    if (!val) {
      toast.error('Please enter your public username or profile URL.');
      return;
    }

    setConnecting((prev) => ({ ...prev, [platform]: true }));
    try {
      const res = await connectPlatform(platform, val);
      if (res?.success) {
        setPlatforms((prev) =>
          prev.map((p) =>
            p.platform === platform
              ? { ...p, connectionStatus: 'connected', username: res.data.username || val }
              : p
          )
        );
        window.dispatchEvent(new CustomEvent('problem-created'));
        toast.success(res.message || `Connected ${platform}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Verification failed');
    } finally {
      setConnecting((prev) => ({ ...prev, [platform]: false }));
    }
  };

  const handleSkipOne = (platform) => {
    setSkippedIds((prev) => new Set(prev).add(platform));
  };

  const handleFinish = async (skipped = false) => {
    setFinishing(true);
    try {
      await completeOnboarding(skipped);
      updateUser({ onboardingCompleted: true });
      setIsOpen(false);
    } catch {
      setIsOpen(false);
    } finally {
      setFinishing(false);
    }
  };

  const connectedCount = platforms.filter((p) => p.connectionStatus === 'connected').length;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-xl bg-[#FFFFFF] dark:bg-[#202520] border border-[#EEEEEE] dark:border-[#303630] p-6 sm:p-7 space-y-6 shadow-[0_16px_48px_rgba(0,0,0,0.2)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="onboarding-title" className="text-xl font-semibold text-text tracking-tight">
              Connect Your Coding Profiles
            </h2>
            <p className="text-sm text-text-secondary">
              Bring all your competitive programming activity into CodeFolio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleFinish(true)}
            disabled={finishing}
            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface-2 cursor-pointer"
            aria-label="Skip onboarding"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Note */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-surface-2 text-xs text-text-secondary">
          <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            None of these platforms support automatic Google-email ownership discovery. Enter only your public username or profile URL—never share passwords.
          </p>
        </div>

        {/* Platform List */}
        <div className="divide-y divide-line border-y border-line">
          {platforms.map((plat) => {
            const isConnected = plat.connectionStatus === 'connected';
            const isSkipped = skippedIds.has(plat.platform);
            const isBusy = Boolean(connecting[plat.platform]);

            return (
              <div key={plat.platform} className="py-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-surface-2 flex items-center justify-center shrink-0">
                      <PlatformLogo platform={plat.platform} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text">{plat.displayName}</p>
                      <p className="text-xs text-muted truncate">{plat.apiType}</p>
                    </div>
                  </div>

                  {isConnected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Connected · @{plat.username}</span>
                    </span>
                  ) : isSkipped ? (
                    <span className="text-xs text-muted shrink-0">Skipped</span>
                  ) : (
                    <span className="text-[11px] font-medium text-medium shrink-0">
                      Manual Connection Required
                    </span>
                  )}
                </div>

                {!isConnected && !isSkipped && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pl-0 sm:pl-12">
                    <input
                      type="text"
                      value={inputs[plat.platform] || ''}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [plat.platform]: e.target.value }))}
                      placeholder={plat.placeholder}
                      disabled={isBusy}
                      onKeyDown={(e) => e.key === 'Enter' && handleConnect(plat.platform)}
                      className="input-base h-9 text-xs flex-1"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConnect(plat.platform)}
                        className="btn-primary !h-9 !min-h-0 px-3.5 text-xs"
                      >
                        {isBusy ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Connecting…</span>
                          </>
                        ) : (
                          <span>Connect</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSkipOne(plat.platform)}
                        className="btn-ghost !h-9 !min-h-0 px-2.5 text-xs"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            disabled={finishing}
            onClick={() => handleFinish(true)}
            className="text-xs text-text-secondary hover:text-text cursor-pointer"
          >
            Skip for now and connect later
          </button>
          <button
            type="button"
            disabled={finishing}
            onClick={() => handleFinish(false)}
            className="btn-primary text-xs w-full sm:w-auto"
          >
            {connectedCount > 0 ? `Continue (${connectedCount} connected)` : 'Continue to CodeFolio'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlatformOnboardingModal;
