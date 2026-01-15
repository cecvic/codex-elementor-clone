import express from "express";
import { createImportRoute } from "./api/import.js";
import { createStatusRoute } from "./api/status.js";
import { createPreviewRoute } from "./api/preview.js";
import { createPublishRoute } from "./api/publish.js";

const app = express();
app.use(express.json({ limit: "2mb" }));

app.post("/import", createImportRoute());
app.get("/status/:jobId", createStatusRoute());
app.get("/preview/:jobId", createPreviewRoute());
app.post("/publish/:jobId", createPublishRoute());

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
