import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const decisionsFile = fileURLToPath(new URL("../docs/ui-decisions.json", import.meta.url));

/** Dev-only storage for the /decisions page: reads and writes docs/ui-decisions.json in the shared repository. */
function decisionStore(): Plugin {
  return {
    name: "karatala-decisions",
    configureServer(server) {
      server.middlewares.use("/api/decisions", async (request, response) => {
        try {
          if (request.method === "GET") {
            const text = await readFile(decisionsFile, "utf8").catch(error => error.code === "ENOENT" ? "{}" : Promise.reject(error));
            response.setHeader("content-type", "application/json");
            response.end(text);
            return;
          }
          if (request.method !== "POST") { response.statusCode = 405; response.end("Use GET or POST."); return; }
          let body = "";
          for await (const chunk of request) { body += chunk; if (body.length > 1_000_000) throw new Error("The answers are larger than 1 MB."); }
          const value = JSON.parse(body);
          if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("The answers must be a JSON object.");
          await writeFile(`${decisionsFile}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
          await rename(`${decisionsFile}.tmp`, decisionsFile);
          response.end("saved");
        } catch (error) {
          response.statusCode = 500;
          response.end(error instanceof Error ? error.message : String(error));
        }
      });
    },
  };
}

export default defineConfig({ plugins: [svelte(), decisionStore()], resolve: { dedupe: ["svelte", "@karatala/ui-komandir"] }, server: { host: "127.0.0.1", port: 3212, strictPort: true, open: false } });
