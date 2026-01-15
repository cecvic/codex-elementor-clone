import { JobState } from "../types/job.js";
import { runImportJob } from "./pipeline.js";

export function enqueueJob(job: JobState) {
  setImmediate(async () => {
    await runImportJob(job);
  });
}
