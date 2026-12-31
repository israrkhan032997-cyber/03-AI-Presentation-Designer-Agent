import { defineConfig, loadEnv } from "vite";
import handler from "./api/studio";
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  function routes(server: any) {
    server.middlewares.use("/api/studio", async (req, res) => {
      try {
        let data = "";
        for await (let chunk of req) {
          data += chunk;
          if (data.length > 400000) {
            res.writeHead(413).end();
            return;
          }
        }
        req.body = data ? JSON.parse(data) : {};
        await handler(req, res);
      } catch {
        res.writeHead(400).end();
      }
    });
  }
  return {
    plugins: [
      {
        name: "studio",
        configureServer: routes,
        configurePreviewServer: routes,
      },
    ],
    build: { chunkSizeWarningLimit: 2000 },
  };
});
