# SlideForge AI

See IMAGE-UPDATE.txt for the Smart default, optional local CLIP and the Image editor.

Turn a brief or notes into an editable PowerPoint. This package includes the React and TypeScript source, a local Node server, the Vercel API handler, sample decks and a Windows launcher.

## Windows quick start

1. Extract the entire ZIP. Install [Node.js 24 LTS](https://nodejs.org/) if needed.
2. Double-click **Start-Windows.cmd**. Leave the console open. The local address is http://127.0.0.1:5173. If that port is busy, add PORT=5174 to .env and restart.
3. Open an example or choose **Notes** and paste the text in examples/solar.txt. Use one heading per line. Separate card points with a vertical bar or use arrows for a process.
4. Select a theme and **Create outline**. Edit titles and drag slides to reorder. Choose **Design slides**.
5. In the editor, edit text in Content, move objects on the canvas, resize with the corner handle and switch designs under Style. Use Quality to check layout warnings before exporting.
6. Choose Export and PowerPoint. Open the downloaded file in PowerPoint or LibreOffice Impress. Click a heading to change it and select individual process arrows to move them.

The Windows launcher installs dependencies and builds on first run. Internet access is required during setup. On macOS and Linux run the following from the repository root.

```sh
npm ci --ignore-scripts
npm run release
npm test
npm start
```

## Connect optional AI writing

Run **Edit-Keys.cmd** to open .env. Paste your own key after the equals sign on the appropriate line. One provider is enough. Save and restart the server. Never paste secrets into a presentation, frontend code or a repository.

- [Gemini](https://aistudio.google.com/apikey) supports writing and thumbnail review.
- [Groq](https://console.groq.com/keys) provides writing and fallback. Model choices can be updated in .env as availability changes.
- Local Ollama is optional. Install a model and set ENABLE_OLLAMA=true and OLLAMA_MODEL to your installed model name. The local endpoint defaults to http://localhost:11434. Small models may struggle with complete JSON decks.

Select Topic for new writing or Document for AI-assisted source summaries. Enable **AI script** in Advanced settings to request speaker notes. A provider badge indicates configured credentials, not a successful request. A real generation is the connection test. Try a short 5-slide brief first. Auto can send the same input to another configured provider after a failure. Select a single provider in Workspace settings if necessary.

Notes mode uses local parsing, even when a key is connected. Long local drafts select sentences and may omit details. Review all slides. Local mode does not research, translate or invent new content. An extracted script in this mode repeats slide points. For short notes use structured input like this.

    The first pilot: Measure demand | Choose a building | Estimate cost
    How it works: Panels → Inverter → Lighting
    Next decision: Compare the pilot results before expanding.

## Documents, images and privacy

- PDF text, DOCX, TXT, MD, CSV, TSV and JSON are read in the browser. No OCR. Use text PDFs. Input is limited to 15 MB and the first 45,000 characters. Local two-column CSV supports a header followed by 2 to 10 category and number pairs. Other tables are processed as text.
- Upload your own JPG, PNG or WebP. Images are center cropped. Choose photos with space around the subject.
- Built-in visuals include 158 themed Lucide-based graphics and 25 photographic assets. Source details are in public/photos/Credits.txt. The app appends credits for sourced photographs at export. Check individual licenses on the original source before publication.
- In Advanced settings, set Visuals to Online for automatic search on eligible slides. Manual online search is in the Image tab. Openverse and Wikimedia Commons receive keywords and image hosts serve photos. Results depend on licensing metadata, CORS and provider availability. Gemini can evaluate search thumbnails. Local ranking uses title matches and pixel detail. Inspect results and replace unsuitable images. Generated diagrams use editable PowerPoint shapes. Process slides also offer separate Mermaid PNG download.
- Drafts and saved versions are stored in the current browser's IndexedDB. Save versions explicitly from History. Browser storage is device and origin specific. Export a JSON backup and attach it to reopen in this application. Do not import untrusted JSON. Keep the included photo directory available.
- For sensitive material use local Notes mode with built-in visuals only. Avoid cloud AI, online search and AI editing. Users are responsible for checking facts, sources and image permissions.

## Seven roles

| Role | Implementation and reason |
|---|---|
| Orchestrator | The creation controller in src/main.tsx sets the brief, orders stages and preserves the outline for human review. |
| Content | api/studio.ts requests a plan, draft and review. Zod validates the output count and structure before use. src/model.ts handles local extracts. |
| Diagram | Process and timeline layouts use native shapes for editability. Mermaid renders an optional standalone PNG. |
| Image | src/media.ts searches permitted image sources, ranks candidates and falls back to the included assets. |
| Design | src/engine.ts maps each element to shared geometry for preview and export. There are 12 themes and 20 layout choices, several sharing grid families. |
| Refinement | Bounded rules check text measurements, overlaps, missing data and duplicate lines, and try layout repairs. Open Quality to review unresolved problems. This is not an independent factual or pixel-level audit. |
| Export | src/export.ts uses PptxGenJS in the browser for native text, charts, pictures and shapes. PDF and PNG are flattened renderings. Script and JSON are separate downloads. |

## Development and deployment

Use Node 24. Install with npm ci --ignore-scripts, run npm run dev and open the address printed by Vite. Run npm run release to type-check, build dist and refresh runtime/api.mjs. Run npm test for the mocked provider tests after rebuilding. The local launcher serves only dist and the local API. Node dependencies are excluded from the archive.

For Vercel, import the project directory containing package.json as the root. Use the Vite framework and the included vercel.json. Configure server environment variables using the names in .env.example. Redeploy after key changes. Check /api/studio for configured provider names. Use the same origin for UI and API. Local Ollama is disabled on Vercel. There is no account system or shared cloud database. Before public traffic, add persistent rate limits, a budget cap and appropriate access controls. The included per-instance request limiter resets on cold starts. API quotas, availability and hosting terms apply. No paid billing is automatically configured.

## Verification checklist

Open each example, change the title, switch themes, undo, reorder and export. Check the retail chart in Impress or PowerPoint, including its data. Review the photo credits and change a process arrow. Test a narrow viewport, an Urdu sample with appropriate fonts installed, and missing provider credentials. Compare the exported deck to the preview before delivery. Font substitution, right-to-left shaping and native chart defaults can vary across devices.
