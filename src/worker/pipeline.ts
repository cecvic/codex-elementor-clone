import { promises as fs } from "fs";
import path from "path";
import { JobState } from "../types/job.js";
import { capturePage } from "../services/capture/index.js";
import { extractPalette } from "../services/capture/styles.js";
import { segmentLayout } from "../services/segment/index.js";
import { classifyBlocks } from "../services/classify/index.js";
import { mapToElementor } from "../services/map/index.js";
import { publishToWordPress } from "../services/publish/index.js";
import { jobPath, writeJob } from "./jobStore.js";

export async function runImportJob(job: JobState): Promise<JobState> {
  const jobDir = jobPath(job.id);

  try {
    job.status = "running";
    job.updatedAt = new Date().toISOString();
    await writeJob(job);

    const capture = await capturePage(job.url, jobDir);
    const domPath = path.join(jobDir, "dom.json");
    await fs.writeFile(domPath, JSON.stringify(capture.dom, null, 2));

    const palette = extractPalette(capture.dom);
    const stylesPath = path.join(jobDir, "styles.json");
    await fs.writeFile(stylesPath, JSON.stringify(palette, null, 2));

    const layout = segmentLayout(capture.dom);
    const layoutPath = path.join(jobDir, "layout.json");
    await fs.writeFile(layoutPath, JSON.stringify(layout, null, 2));

    const classifications = await classifyBlocks(capture.dom, layout);
    const blocksPath = path.join(jobDir, "blocks.json");
    await fs.writeFile(blocksPath, JSON.stringify(classifications, null, 2));

    const elementor = mapToElementor(capture.dom, layout, classifications, palette);
    const elementorPath = path.join(jobDir, "elementor.json");
    await fs.writeFile(elementorPath, JSON.stringify(elementor, null, 2));

    job.artifacts = {
      screenshot: "screenshot.png",
      elementorJson: "elementor.json",
      styles: "styles.json",
      layout: "layout.json",
      blocks: "blocks.json",
    };

    job.status = "completed";
    job.updatedAt = new Date().toISOString();
    await writeJob(job);

    return job;
  } catch (error) {
    job.status = "failed";
    job.updatedAt = new Date().toISOString();
    job.error = error instanceof Error ? error.message : "Unknown error";
    await writeJob(job);
    return job;
  }
}

export async function publishJob(job: JobState): Promise<JobState> {
  const jobDir = jobPath(job.id);
  const title = `Imported ${new URL(job.url).hostname}`;
  const publish = await publishToWordPress(jobDir, title);

  const publishPath = path.join(jobDir, "publish.json");
  await fs.writeFile(publishPath, JSON.stringify(publish, null, 2));

  job.artifacts.publish = "publish.json";
  job.updatedAt = new Date().toISOString();
  await writeJob(job);

  return job;
}
