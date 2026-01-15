import { promises as fs } from "fs";
import { Request, Response } from "express";
import path from "path";
import { readJob, jobPath } from "../worker/jobStore.js";
import { publishJob } from "../worker/pipeline.js";

export function createPublishRoute() {
  return async (req: Request, res: Response) => {
    const job = await readJob(req.params.jobId);
    if (!job) {
      res.status(404).json({ error: "job not found" });
      return;
    }

    if (job.status !== "completed") {
      res.status(400).json({ error: `job status is ${job.status}` });
      return;
    }

    const updated = await publishJob(job);
    if (!updated.artifacts.publish) {
      res.status(500).json({ error: "publish artifact missing" });
      return;
    }

    const publishPath = path.join(jobPath(updated.id), updated.artifacts.publish);
    const publishData = await fs.readFile(publishPath, "utf-8");
    res.json(JSON.parse(publishData));
  };
}
