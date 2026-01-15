import fetch from "node-fetch";
import { promises as fs } from "fs";

export interface PublishResult {
  pageUrl: string;
  editorUrl: string;
  pageId: number;
}

export async function publishToWordPress(jobDir: string, pageTitle: string): Promise<PublishResult> {
  const wpUrl = process.env.WP_URL;
  const wpUser = process.env.WP_USER;
  const wpPassword = process.env.WP_APP_PASSWORD;

  if (!wpUrl || !wpUser || !wpPassword) {
    throw new Error("WP_URL, WP_USER, and WP_APP_PASSWORD must be set");
  }

  const rawElementor = await fs.readFile(`${jobDir}/elementor.json`, "utf-8");
  const parsed = JSON.parse(rawElementor) as { content?: unknown } | unknown;
  const elementorData = Array.isArray((parsed as { content?: unknown }).content)
    ? JSON.stringify((parsed as { content?: unknown }).content)
    : rawElementor;
  const auth = Buffer.from(`${wpUser}:${wpPassword}`).toString("base64");

  const baseUrl = wpUrl.endsWith("/") ? wpUrl.slice(0, -1) : wpUrl;
  const response = await fetch(`${baseUrl}/?rest_route=/wp/v2/pages`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: pageTitle,
      status: "publish",
      meta: {
        _elementor_data: elementorData,
        _elementor_edit_mode: "builder",
        _elementor_template_type: "wp-page",
      },
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`WordPress publish failed: ${response.status} ${message}`);
  }

  const payload = (await response.json()) as { id: number; link: string };
  return {
    pageId: payload.id,
    pageUrl: payload.link,
    editorUrl: `${wpUrl}/wp-admin/post.php?post=${payload.id}&action=elementor`,
  };
}
