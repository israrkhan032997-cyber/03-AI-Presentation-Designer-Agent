# AI Presentation Designer Agent

SlideForge turns a topic, document or set of notes into an editable PowerPoint presentation. Review the outline, replace images and adjust the layout before you export.

## Live Demo

[Open AI Presentation Designer Agent](https://03-ai-presentation-designer-agent.vercel.app/)

## Overview

![SlideForge workspace with a five-slide Generative AI brief, audience and language settings, and an Ember theme preview](screenshots/slideforge-overview.webp)

1. Start with **Topic**, **Document** or **Notes**. Choose the audience, language and slide count.
2. Select **Create outline** to edit headings and reorder slides. Select **Design slides** to open the editor.
3. Review image matches, switch themes and check **Quality** for layout warnings.
4. Export an editable PowerPoint, a PDF, PNG images or a speaker script. Save a JSON backup to continue on another device.

## Tech Stack

| Component | Technology |
| --- | --- |
| Interface | React, TypeScript, Vite |
| API and validation | Node.js, Vercel Functions, Zod |
| AI writing | Google Gemini, Groq and optional local Ollama |
| Document import | PDF.js, Mammoth, Papa Parse |
| Image search | Openverse, Wikimedia Commons and optional local CLIP ranking |
| Diagrams and export | Mermaid, PptxGenJS, jsPDF |
| Draft storage | IndexedDB via idb-keyval |

## Getting Started

Install [Node.js 24 LTS](https://nodejs.org/) and Git. Run these commands in Windows Command Prompt.

```cmd
git clone https://github.com/israrkhan032997-cyber/03-AI-Presentation-Designer-Agent.git
cd 03-AI-Presentation-Designer-Agent
npm ci
copy .env.example .env
npm run dev
```

On macOS or Linux, use `cp .env.example .env` for the copy step. Open the address printed by Vite, usually [http://localhost:5173](http://localhost:5173).

**Try it without an API key.** Choose **Notes**, paste the text from [examples/solar.txt](examples/solar.txt) and set **Visuals** to **Built-in**. Create the outline, change a heading and export the deck to check that the text remains editable.

## Environment Variables

Use [`.env.example`](.env.example) as the template. For cloud writing, add one provider key to your local `.env` and restart the server. Set both keys to allow fallback in Auto mode. Keep keys out of Git and browser code.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | [Google AI Studio key](https://aistudio.google.com/apikey) for writing and optional image review |
| `GEMINI_MODEL` | Gemini model ID, default `gemini-3.1-flash-lite` |
| `GROQ_API_KEY` | [Groq key](https://console.groq.com/keys) for writing |
| `GROQ_MODEL` | Groq model ID, default `openai/gpt-oss-120b` |
| `ENABLE_OLLAMA` | Set to `true` to enable Ollama locally |
| `OLLAMA_BASE_URL` | Local Ollama server, default `http://localhost:11434` |
| `OLLAMA_MODEL` | Installed model name, default `gemma3:1b` |

## Data and Images

Drafts stay in the current browser. Cloud writing sends your input to the selected provider. Auto mode may retry with another configured provider. For sensitive material, use **Notes** with **Built-in** visuals and skip AI editing.

Smart image search uses slide keywords to find photos. Gemini may review thumbnails and slide text. Check the match and license before publishing. Use **Match image** to find an alternative or upload your own photo. See the [image guide](IMAGE-UPDATE.txt) and [photo credits](public/photos/Credits.txt).

## Build and Test

```sh
npm run release
npm test
npm start
```

The release command builds `dist` and `runtime/api.mjs` for the local server and Windows launcher. Stop the development server before running `npm start`.

For Vercel, import the repository root as a Vite project, add the provider variables in project settings and redeploy. Local Ollama is disabled on Vercel. Set provider spending limits and persistent rate limits before opening the API to heavy traffic.
