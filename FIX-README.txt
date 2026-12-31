SlideForge AI update
1. Extract to a new folder. Keep your original folder.
2. Copy only .env from the original SlideForge folder beside Start-Windows.cmd.
3. Run Edit-Keys.cmd. Keep your keys. Recommended model settings:
GEMINI_MODEL=gemini-3.1-flash-lite
GROQ_MODEL=openai/gpt-oss-120b
4. Stop the old server with Ctrl+C. Run Start-Windows.cmd in this folder.
5. Use the same address and browser as before. Press Ctrl+F5.
6. Workspace settings > Test AI connections uses one small generation per configured provider. No prompt or source documents are sent by the test.
7. Select a passing provider or Auto. Try Topic with five slides.
8. If a test fails, share the status only. Never share .env or your API keys.

The older Groq Llama defaults are mapped to GPT OSS automatically at runtime. The app shows a status for each provider and separates formatting failures from access failures. Provider availability depends on your account, keys and quota. No new project installation is needed beyond the Node version used for the previous package.
