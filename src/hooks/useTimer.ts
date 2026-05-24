import { useState, useEffect, useCallback, useRef } from 'react';

export interface TimerState {
  elapsed: number;
  isRunning: boolean;
  isPaused: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  stop: () => void;
}

/**
 * Hook de timer para sessões de foco.
 * Conta em segundos.
 */
export function useTimer(targetSeconds?: number): TimerState {
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    clearTimer();
    setElapsed(0);
    setIsRunning(true);
    setIsPaused(false);
    intervalRef.current = setInterval(() => {
      setElapsed((prev) => {
        if (targetSeconds && prev + 1 >= targetSeconds) {
          clearTimer();
          setIsRunning(false);
          return targetSeconds;
        }
        return prev + 1;
      });
    }, 1000);
  }, [clearTimer, targetSeconds]);

  const pause = useCallback(() => {
    clearTimer();
    setIsPaused(true);
  }, [clearTimer]);

  const resume = useCallback(() => {
    setIsPaused(false);
    intervalRef.current = setInterval(() => {
      setElapsed((prev) => {
        if (targetSeconds && prev + 1 >= targetSeconds) {
          clearTimer();
          setIsRunning(false);
          return targetSeconds;
        }
        return prev + 1;
      });
    }, 1000);
  }, [clearTimer, targetSeconds]);

  const reset = useCallback(() => {
    clearTimer();
    setElapsed(0);
    setIsRunning(false);
    setIsPaused(false);
  }, [clearTimer]);

  const stop = useCallback(() => {
    clearTimer();
    setIsRunning(false);
    setIsPaused(false);
  }, [clearTimer]);

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  return { elapsed, isRunning, isPaused, start, pause, resume, reset, stop };
}
