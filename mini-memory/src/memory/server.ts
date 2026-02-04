import http from "node:http";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { getConfig } from "./config.js";
import { indexMemory } from "./index.js";
import { searchMemory } from "./search.js";
import { synthesizeAnswer } from "./answer.js";

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

async function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

async function appendMemory(rootDir: string, content: string, title?: string) {
  const memoryDir = path.join(rootDir, "memory");
  await fs.mkdir(memoryDir, { recursive: true });
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const day = `${y}-${m}-${d}`;
  const base = title ? slugify(title) : slugify(content.slice(0, 80));
  const suffix = crypto.randomBytes(3).toString("hex");
  const filename = `${day}-${base || "memory"}-${suffix}.md`;
  const filePath = path.join(memoryDir, filename);
  const body = `# ${title || "Memory"}\n\n${content.trim()}\n`;
  await fs.writeFile(filePath, body, "utf-8");
  return { filePath };
}

function resolvePublicDir(rootDir: string) {
  const distPath = path.join(rootDir, "dist", "web");
  const srcPath = path.join(rootDir, "src", "web");
  return fs
    .stat(distPath)
    .then(() => distPath)
    .catch(() => srcPath);
}

export async function startServer(port: number) {
  const config = getConfig();
  const publicDir = await resolvePublicDir(config.rootDir);

  if (config.autoIndexOnStart) {
    indexMemory(config).catch((err) => {
      console.error("Auto-index on start failed:", err);
    });
  }

  if (config.autoIndexIntervalMs > 0) {
    setInterval(() => {
      indexMemory(config).catch((err) => {
        console.error("Auto-index interval failed:", err);
      });
    }, config.autoIndexIntervalMs);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = req.url ?? "/";
      if (url.startsWith("/api/memory") && req.method === "POST") {
        try {
          const body = await readBody(req);
          const payload = JSON.parse(body || "{}") as {
            content?: string;
            title?: string;
            index?: boolean;
          };
          const content = payload.content?.trim();
          if (!content) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: false, error: "Content is required" }));
            return;
          }
          const result = await appendMemory(config.rootDir, content, payload.title);
          if (payload.index) {
            await indexMemory(config);
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true, path: result.filePath }));
          return;
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ ok: false, error: (err as Error).message ?? "Save failed" })
          );
          return;
        }
      }

      if (url.startsWith("/api/index") && req.method === "POST") {
        try {
          await indexMemory(config);
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true }));
          return;
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ ok: false, error: (err as Error).message ?? "Index failed" })
          );
          return;
        }
      }

      if (url.startsWith("/api/search") && req.method === "POST") {
        try {
          const body = await readBody(req);
          const payload = JSON.parse(body || "{}") as { query?: string };
          const query = payload.query?.trim();
          if (!query) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: false, error: "Query is required" }));
            return;
          }
          const results = await searchMemory(config, query);
          const answer = await synthesizeAnswer(
            config,
            query,
            results.map((result) => ({
              path: result.path,
              startLine: result.startLine,
              endLine: result.endLine,
              text: result.text,
            }))
          );
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true, results, answer }));
          return;
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ ok: false, error: (err as Error).message ?? "Search failed" })
          );
          return;
        }
      }

      if (url.startsWith("/api/health")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
        return;
      }

      let filePath = url === "/" ? "/index.html" : url;
      const resolved = path.join(publicDir, filePath);
      const ext = path.extname(resolved);
      const content = await fs.readFile(resolved);
      res.writeHead(200, { "Content-Type": MIME[ext] ?? "application/octet-stream" });
      res.end(content);
    } catch (err) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Not found" }));
    }
  });

  return new Promise<void>((resolve) => {
    server.listen(port, () => {
      resolve();
    });
  });
}
