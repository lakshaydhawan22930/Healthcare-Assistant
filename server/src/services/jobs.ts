type Job = () => Promise<void>;

/**
 * Tiny in-process job queue: sequential, with retry + backoff.
 * Good enough for dev / a single instance. In prod this would be SQS + a worker.
 */
class JobQueue {
  private queue: { job: Job; attempts: number; label: string }[] = [];
  private running = false;
  private maxAttempts = 3;

  enqueue(label: string, job: Job) {
    this.queue.push({ job, attempts: 0, label });
    void this.drain();
  }

  private async drain() {
    if (this.running) return;
    this.running = true;
    while (this.queue.length) {
      const item = this.queue.shift()!;
      try {
        await item.job();
      } catch (err) {
        item.attempts += 1;
        const msg = (err as Error).message;
        if (item.attempts < this.maxAttempts) {
          const delay = 1000 * 2 ** item.attempts;
          console.warn(`[jobs] "${item.label}" failed (attempt ${item.attempts}), retrying in ${delay}ms: ${msg}`);
          setTimeout(() => {
            this.queue.push(item);
            void this.drain();
          }, delay);
        } else {
          console.error(`[jobs] "${item.label}" gave up after ${item.attempts} attempts: ${msg}`);
        }
      }
    }
    this.running = false;
  }
}

export const jobs = new JobQueue();
