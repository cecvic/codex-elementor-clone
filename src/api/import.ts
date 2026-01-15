import { Request, Response } from "express";
import { v4 as uuid } from "uuid";
import { JobState } from "../types/job.js";
import { createJob } from "../worker/jobStore.js";
import { enqueueJob } from "../worker/queue.js";

export function createImportRoute() {
  return async (req: Request, res: Response) => {
    const url = typeof req.body?.url === "string" ? req.body.url : "";
    if (!url) {
      res.status(400).json({ error: "url is required" });
      return;
    }

    const jobId = uuid();
    const now = new Date().toISOString();
    const job: JobState = {
      id: jobId,
      url,
      status: "queued",
      createdAt: now,
      updatedAt: now,
      artifacts: {},
    };

    await createJob(job);
    enqueueJob(job);

    res.json({ jobId, statusUrl: `/status/${jobId}` });
  };
}
