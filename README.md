# WordPress Elementor Importer MVP

Local MVP that captures a marketing page URL and recreates it inside WordPress using Elementor core widgets. The pipeline renders the page with Playwright, segments the layout, classifies blocks (rules-first with OpenAI fallback), maps to Elementor JSON, and publishes the page to a local WordPress instance.

## How It Works

1. **Capture**: Playwright renders the URL, captures DOM + styles + screenshot.
2. **Segment**: Groups elements into sections and columns.
3. **Classify**: Labels blocks using rules with optional OpenAI fallback.
4. **Map**: Converts blocks into Elementor widget JSON.
5. **Publish**: Creates a WordPress page with Elementor data.

Artifacts are stored locally in `storage/jobs/<jobId>` for inspection.

## Prerequisites

- Node.js 20
- Docker + Docker Compose
- OpenAI API key (optional but recommended for fallback classification)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start WordPress + Elementor:
   ```bash
   npm run wp:up
   ```

3. Generate a WordPress application password:
   ```bash
   npm run wp:app-password
   ```

4. Create `.env` from `.env.example` and fill in:
   - `WP_URL`
   - `WP_USER`
   - `WP_APP_PASSWORD`
   - `OPENAI_API_KEY` (optional)

## Run the API

```bash
npm run dev
```

API runs at `http://localhost:3000`.

## Import a Page

### Import Only
```bash
npm run cli:import -- --url=https://example.com
```

### Import and Publish
```bash
npm run cli:import:publish -- --url=https://example.com
```

## API Endpoints

- `POST /import` → `{ url }`
- `GET /status/:jobId`
- `GET /preview/:jobId`
- `POST /publish/:jobId`

## Environment Variables

See `.env.example` for all available settings.

Key options:
- `CLASSIFIER_MODE=rules|hybrid`
- `OPENAI_API_KEY` for LLM fallback

## Testing with agent-browser

Use `agent-browser` to verify output pages and Elementor editability with visual context.

**Quick loop (recommended)**
1. Run import + publish (`npm run cli:import:publish -- --url=https://example.com`).
2. Open the published page in the browser.
3. Open the Elementor editor to verify widgets are editable.
4. Capture screenshots and compare visually.

**Core commands**
```bash
agent-browser open http://localhost:8080
agent-browser snapshot -i --json
agent-browser click "text=Imported" 
agent-browser screenshot storage/last-page.png --full
agent-browser open http://localhost:8080/wp-admin
agent-browser snapshot -i --json
agent-browser find role link click --name "Edit with Elementor"
```

**Snapshot-first workflow**
```bash
agent-browser open http://localhost:8080
agent-browser snapshot -i --json
agent-browser click @e2
agent-browser snapshot -i --json
```

**Tips**
- Use `agent-browser snapshot -i --json` to get deterministic refs.
- Use `agent-browser open <url> --headed` for visible browsing when debugging.
- Use `agent-browser screenshot <path> --full` to capture full-page diffs.

## Notes

- This MVP is optimized for **clean editability** over pixel perfection.
- Uses Elementor **core widgets only**.
- Desktop layout only (single page).

