import { useState, useEffect, useRef, useCallback } from 'react';
import { checkApiHealth } from '../api/auth';

const INITIAL_TIMEOUT_MS = 60000; // Allow Render free-tier instances time to wake up
const RETRY_TIMEOUT_MS = 20000;
const RETRY_INTERVAL_MS = 7000; // Retry every 7s while unavailable

/**
 * Monitors backend API availability for auth screens.
 * - Checks immediately on mount (`checking` state).
 * - Stops polling once `connected`.
 * - Retries every 7s while `disconnected` without overlapping requests.
 * - Resumes checking on browser `offline`/`online` transitions or `markDisconnected()`.
 * - Cleans up timers and aborts in-flight requests on unmount.
 */
export function useServerHealth() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'connected' | 'disconnected'

  const mountedRef = useRef(true);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const inFlightRef = useRef(false);
  const statusRef = useRef('checking');

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const runCheck = useCallback(
    async (isInitial = false) => {
      if (!mountedRef.current || inFlightRef.current) return;

      clearTimer();
      inFlightRef.current = true;

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await checkApiHealth({
          signal: controller.signal,
          timeoutMs: isInitial ? INITIAL_TIMEOUT_MS : RETRY_TIMEOUT_MS,
        });

        if (!mountedRef.current) return;
        statusRef.current = 'connected';
        setStatus('connected');
        clearTimer(); // Stop polling once connected
      } catch {
        if (!mountedRef.current || controller.signal.aborted) return;

        statusRef.current = 'disconnected';
        setStatus('disconnected');
        timerRef.current = setTimeout(() => {
          runCheck(false);
        }, RETRY_INTERVAL_MS);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          inFlightRef.current = false;
        }
      }
    },
    [clearTimer]
  );

  const markDisconnected = useCallback(() => {
    if (!mountedRef.current) return;
    statusRef.current = 'disconnected';
    setStatus('disconnected');
    clearTimer();
    if (!inFlightRef.current) {
      timerRef.current = setTimeout(() => {
        runCheck(false);
      }, RETRY_INTERVAL_MS);
    }
  }, [clearTimer, runCheck]);

  useEffect(() => {
    mountedRef.current = true;
    inFlightRef.current = false;
    runCheck(true);

    const handleOffline = () => {
      if (!mountedRef.current) return;
      clearTimer();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      inFlightRef.current = false;
      statusRef.current = 'disconnected';
      setStatus('disconnected');
      timerRef.current = setTimeout(() => {
        runCheck(false);
      }, RETRY_INTERVAL_MS);
    };

    const handleOnline = () => {
      if (!mountedRef.current) return;
      if (statusRef.current !== 'connected') {
        runCheck(false);
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      mountedRef.current = false;
      clearTimer();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      inFlightRef.current = false;
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [clearTimer, runCheck]);

  return {
    status,
    isConnected: status === 'connected',
    markDisconnected,
    recheck: () => runCheck(false),
  };
}

export default useServerHealth;
