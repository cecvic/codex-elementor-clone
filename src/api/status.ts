import { Request, Response } from "express";
import { readJob } from "../worker/jobStore.js";

export function createStatusRoute() {
  return async (req: Request, res: Response) => {
    const job = await readJob(req.params.jobId);
    if (!job) {
      res.status(404).json({ error: "job not found" });
      return;
    }

    res.json(job);
  };
}
