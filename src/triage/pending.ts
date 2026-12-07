type TriageJob = () => Promise<void>;

let running: Promise<void> | undefined;
let queued: TriageJob | undefined;

const drain = async (first: TriageJob): Promise<void> => {
  let job: TriageJob | undefined = first;

  try {
    while (job) {
      queued = undefined;
      await job();
      job = queued;
    }
  } finally {
    running = undefined;
  }
};

export function scheduleTriage(job: TriageJob): void {
  if (running) queued = job;
  else running = drain(job);
}

export const triageSettled = (): Promise<void> => running ?? Promise.resolve();
