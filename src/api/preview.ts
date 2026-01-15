import { Request, Response } from "express";
import path from "path";
import { readJob } from "../worker/jobStore.js";
import { jobPath } from "../worker/jobStore.js";

export function createPreviewRoute() {
  return async (req: Request, res: Response) => {
    const job = await readJob(req.params.jobId);
    if (!job) {
      res.status(404).json({ error: "job not found" });
      return;
    }

    const base = jobPath(job.id);
    res.json({
      screenshotPath: job.artifacts.screenshot ? path.join(base, job.artifacts.screenshot) : null,
      elementorJsonPath: job.artifacts.elementorJson ? path.join(base, job.artifacts.elementorJson) : null,
      stylesPath: job.artifacts.styles ? path.join(base, job.artifacts.styles) : null,
      layoutPath: job.artifacts.layout ? path.join(base, job.artifacts.layout) : null,
      blocksPath: job.artifacts.blocks ? path.join(base, job.artifacts.blocks) : null,
    });
  };
}
