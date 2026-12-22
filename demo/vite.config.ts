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

const tokenSetFile = fileURLToPath(new URL("./token-set.json", import.meta.url));

/** Dev-only storage for the /theme-tokens page: reads and writes the token colors that the user set for each theme in demo/token-set.json. */
function themeTokenStore(): Plugin {
  return {
    name: "karatala-theme-tokens",
    configureServer(server) {
      server.middlewares.use("/api/theme-tokens", async (request, response) => {
        try {
          if (request.method === "GET") {
            const text = await readFile(tokenSetFile, "utf8").catch(error => error.code === "ENOENT" ? "{}" : Promise.reject(error));
            response.setHeader("content-type", "application/json");
            response.end(text);
            return;
          }
          if (request.method !== "POST") { response.statusCode = 405; response.end("Use GET or POST."); return; }
          let body = "";
          for await (const chunk of request) { body += chunk; if (body.length > 200_000) throw new Error("The token colors are larger than 200 KB."); }
          const value = JSON.parse(body) as Record<string, Record<string, unknown>>;
          const themes: Record<string, Record<string, string>> = {};
          for (const theme of ["light", "dark", "original", "shravanam", "komandir"]) {
            const tokens: Record<string, string> = {};
            for (const [name, color] of Object.entries(value?.[theme] ?? {})) {
              if (!/^[a-z-]+$/.test(name)) throw new Error(`Token name "${name}" has characters that are not allowed. Use small letters and hyphens, for example neutral-hover.`);
              if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Color "${String(color)}" of ${name} is not a 6-digit hex color. Use the form #rrggbb, for example #9f9f9f.`);
              tokens[name] = color.toLowerCase();
            }
            themes[theme] = tokens;
          }
          await writeFile(`${tokenSetFile}.tmp`, `${JSON.stringify(themes, null, 2)}\n`);
          await rename(`${tokenSetFile}.tmp`, tokenSetFile);
          response.end("saved");
        } catch (error) {
          response.statusCode = 400;
          response.end(error instanceof Error ? error.message : String(error));
        }
      });
    },
  };
}

export default defineConfig({ plugins: [svelte(), decisionStore(), themeTokenStore()], resolve: { dedupe: ["svelte", "@karatala/ui"] }, server: { host: "127.0.0.1", port: 3212, strictPort: true, open: false } });
