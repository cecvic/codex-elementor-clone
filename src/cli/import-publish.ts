import fetch from "node-fetch";

const apiBase = process.env.API_BASE ?? "http://localhost:3000";
const urlArg = process.argv.find((arg) => arg.startsWith("--url="));

if (!urlArg) {
  console.error("Usage: npm run cli:import:publish -- --url=https://example.com");
  process.exit(1);
}

const url = urlArg.replace("--url=", "").trim();

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  const response = await fetch(`${apiBase}/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    console.error(`Import failed: ${response.status}`);
    console.error(await response.text());
    process.exit(1);
  }

  const payload = (await response.json()) as { jobId: string; statusUrl: string };
  console.log(`Job ${payload.jobId} queued.`);

  while (true) {
    await sleep(3000);
    const statusRes = await fetch(`${apiBase}${payload.statusUrl}`);
    if (!statusRes.ok) {
      console.error(`Status error: ${statusRes.status}`);
      console.error(await statusRes.text());
      process.exit(1);
    }

    const status = (await statusRes.json()) as { status: string; error?: string };
    console.log(`Status: ${status.status}`);

    if (status.status === "completed") {
      const publishRes = await fetch(`${apiBase}/publish/${payload.jobId}`, { method: "POST" });
      if (!publishRes.ok) {
        console.error(`Publish failed: ${publishRes.status}`);
        console.error(await publishRes.text());
        process.exit(1);
      }

      const publish = (await publishRes.json()) as { pageUrl: string; editorUrl: string };
      console.log(`Published: ${publish.pageUrl}`);
      console.log(`Elementor Editor: ${publish.editorUrl}`);
      break;
    }

    if (status.status === "failed") {
      console.error(`Job failed: ${status.error ?? "unknown error"}`);
      process.exit(1);
    }
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
