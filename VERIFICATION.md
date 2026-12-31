# Release checks

- TypeScript check and production Vite build completed. Prebuilt server tested on Node 24 in Linux.
- Chromium test covered sample decks, Quality, editing, local persistence after reload, outline generation, CSV to chart, PDF text import, PDF download and PPTX downloads. Home viewport width was checked at 390 pixels. The supplied eight-page text PDF yielded 17,299 characters.
- Opened four exported files with python-pptx and checked native text, chart count and shape bounds. Rendered the examples with LibreOffice Impress for visual review. The retail example contains one native chart. Source credits are additional slides.
- Six mocked API tests cover quota fallback, invalid counts and provider pinning. Run npm test after npm run release to repeat.
- Demo shows local structured notes through editing, export and in-app presentation mode. No external paid services were used.
- Not verified with real Gemini, Groq or Ollama credentials, a live Vercel deployment, Windows, PowerPoint desktop or all possible image host CORS policies. Provider model IDs, free quota and online results can change.

## Image matching update
Nine automated tests passed, including subject focus, alternate terms and near-duplicate hashes. Browser checks covered four built-in subject matches, regeneration, duplicate filtering, rejecting an unrelated search result, replacement and PPTX export. A separate test replayed downloaded Openverse search results and real photos locally to verify solar photo selection and attribution. Live browser access to external image hosts, live Gemini vision and optional CLIP inference were not confirmed.
