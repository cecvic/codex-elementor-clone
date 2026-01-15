import { promises as fs } from "fs";
import path from "path";
import { JobState } from "../types/job.js";

const storageRoot = path.resolve("storage", "jobs");

export const jobPath = (jobId: string) => path.join(storageRoot, jobId);
const jobStatePath = (jobId: string) => path.join(jobPath(jobId), "state.json");

export async function createJob(job: JobState): Promise<void> {
  await fs.mkdir(jobPath(job.id), { recursive: true });
  await writeJob(job);
}

export async function writeJob(job: JobState): Promise<void> {
  await fs.writeFile(jobStatePath(job.id), JSON.stringify(job, null, 2));
}

export async function readJob(jobId: string): Promise<JobState | null> {
  try {
    const data = await fs.readFile(jobStatePath(jobId), "utf-8");
    return JSON.parse(data) as JobState;
  } catch {
    return null;
  }
}
