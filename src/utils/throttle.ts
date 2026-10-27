export interface ThrottledTask {
  /** Runs the task now if the interval has passed, otherwise once when it does. */
  schedule: () => void;
  /** Runs a pending call immediately. */
  flush: () => void;
  cancel: () => void;
}

/** Runs `task` at most once per `intervalMs`, never dropping the last scheduled call. */
export function throttleTask(task: () => void, intervalMs: number): ThrottledTask {
  let lastRun = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const run = () => {
    timer = null;
    lastRun = Date.now();
    task();
  };

  return {
    schedule() {
      if (timer) return;
      const wait = Math.max(0, lastRun + intervalMs - Date.now());
      timer = setTimeout(run, wait);
    },
    flush() {
      if (!timer) return;
      clearTimeout(timer);
      run();
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
