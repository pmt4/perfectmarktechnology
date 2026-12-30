// Local server for the Perfect Mark Technology site.
// Run: node server.mjs   (or: npm start)
// Open: http://localhost:8888  and  http://localhost:8888/admin.html

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// On a cloud host, PMT_STORAGE_DIR points to the persistent disk (for example /var/data).
// Locally it is not set, so files stay in the project folder.
const STORE_DIR = process.env.PMT_STORAGE_DIR || ROOT;
const SEED_DATA_DIR = path.join(ROOT, "data");
const DATA_DIR = path.join(STORE_DIR, "data");
const UPLOAD_DIR = path.join(STORE_DIR, "uploads");
const LOCAL_DIR = path.join(STORE_DIR, ".local");
const AUTH_FILE = path.join(LOCAL_DIR, "admin.json");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const CONTENT_PAGES = ["home", "projects", "software", "samples", "clients"];
const IS_CLOUD = process.env.NODE_ENV === "production" || !!process.env.RENDER || !!process.env.RAILWAY_ENVIRONMENT || !!process.env.FLY_APP_NAME;
const PORT_ARG = (process.argv.find((a) => a.startsWith("--port=")) || "").split("=")[1];
const PORT = Number(PORT_ARG || (IS_CLOUD && process.env.PORT) || process.env.PMT_PORT || 8888);
const HOST_ARG = (process.argv.find((a) => a.startsWith("--host=")) || "").split("=")[1];
const HOST = HOST_ARG || process.env.PMT_HOST || (IS_CLOUD ? "0.0.0.0" : "127.0.0.1");

const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const RECOVERY_KEY = process.env.ADMIN_RECOVERY_KEY || "pmt-recovery-2018";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function sendJson(res, data, status = 200) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(body);
}

function currentPassword() {
  try {
    const raw = fs.readFileSync(AUTH_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.password === "string" && parsed.password) return parsed.password;
  } catch {
    // No saved password yet: use the default.
  }
  return DEFAULT_PASSWORD;
}

function savePassword(next) {
  ensureDir(LOCAL_DIR);
  fs.writeFileSync(AUTH_FILE, JSON.stringify({ password: next }, null, 2));
}

function passwordMatches(given, expected) {
  if (!expected || typeof given !== "string" || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function isAdmin(req) {
  return passwordMatches(String(req.headers["x-admin-key"] || ""), currentPassword());
}

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("Body too large."));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJsonBody(req) {
  try {
    const buf = await readBody(req);
    return JSON.parse(buf.toString("utf8"));
  } catch {
    return null;
  }
}

function readProducts() {
  let raw = null;
  try {
    raw = fs.readFileSync(PRODUCTS_FILE, "utf8");
  } catch {
    // First run on a new disk: use the bundled product list.
    try {
      raw = fs.readFileSync(path.join(SEED_DATA_DIR, "products.json"), "utf8");
    } catch {
      return [];
    }
  }
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeProducts(list) {
  ensureDir(DATA_DIR);
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(list, null, 2));
}

function slugId(name) {
  const base = String(name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (base || "product") + "-" + Math.random().toString(36).slice(2, 8);
}

const CATEGORY_KEYS = ["laser", "dotpeen", "co2", "cleaning", "wire", "other"];

function normalizeProduct(raw) {
  const p = raw && typeof raw === "object" ? raw : {};
  const name = String(p.name || "").trim().slice(0, 140);
  const category = CATEGORY_KEYS.includes(p.category) ? p.category : "other";
  return {
    id: String(p.id || "").trim() || slugId(name),
    name,
    category,
    tag: String(p.tag || "").trim().slice(0, 40),
    description: String(p.description || "").trim().slice(0, 500),
    specs: Array.isArray(p.specs) ? p.specs.map((s) => String(s).trim()).filter(Boolean).slice(0, 30) : [],
    image: String(p.image || "").trim().slice(0, 500),
    video: String(p.video || "").trim().slice(0, 500),
  };
}

async function handleApi(req, res, url) {
  const route = url.pathname;
  const method = req.method;

  if (route === "/api/login" && method === "POST") {
    const body = await readJsonBody(req);
    const pass = body && typeof body.password === "string" ? body.password : "";
    if (passwordMatches(pass, currentPassword())) return sendJson(res, { ok: true });
    return sendJson(res, { ok: false, error: "Incorrect password." }, 401);
  }

  if (route === "/api/password" && method === "POST") {
    const body = await readJsonBody(req);
    const action = String((body && body.action) || "");
    const next = String((body && body.next) || "");
    if (next.length < 6) return sendJson(res, { ok: false, error: "New password must be at least 6 characters." }, 400);
    if (next.length > 100) return sendJson(res, { ok: false, error: "New password is too long." }, 400);
    if (action === "change") {
      if (!isAdmin(req)) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
      savePassword(next);
      return sendJson(res, { ok: true });
    }
    if (action === "reset") {
      const given = String((body && body.recovery) || "");
      if (!passwordMatches(given, RECOVERY_KEY)) return sendJson(res, { ok: false, error: "Recovery key is wrong." }, 401);
      savePassword(next);
      return sendJson(res, { ok: true });
    }
    return sendJson(res, { ok: false, error: "Unknown action." }, 400);
  }

  if (route === "/api/products") {
    if (method === "GET") return sendJson(res, { ok: true, products: readProducts() });
    if (!isAdmin(req)) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);

    if (method === "POST") {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, { ok: false, error: "Invalid request body." }, 400);
      if (Array.isArray(body.seed)) {
        const products = body.seed.map(normalizeProduct);
        writeProducts(products);
        return sendJson(res, { ok: true, products, imported: products.length });
      }
      const products = readProducts();
      const product = normalizeProduct(body);
      if (!product.name) return sendJson(res, { ok: false, error: "Product name is required." }, 400);
      if (products.some((p) => p.id === product.id)) {
        return sendJson(res, { ok: false, error: "A product with this id already exists." }, 409);
      }
      products.push(product);
      writeProducts(products);
      return sendJson(res, { ok: true, products });
    }

    if (method === "PUT") {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, { ok: false, error: "Invalid request body." }, 400);
      const id = String(body.id || "");
      const products = readProducts();
      const index = products.findIndex((p) => p.id === id);
      if (index === -1) return sendJson(res, { ok: false, error: "Product not found." }, 404);
      const updated = normalizeProduct({ ...products[index], ...body, id });
      if (!updated.name) return sendJson(res, { ok: false, error: "Product name is required." }, 400);
      products[index] = updated;
      writeProducts(products);
      return sendJson(res, { ok: true, products });
    }

    if (method === "DELETE") {
      const id = url.searchParams.get("id") || "";
      const products = readProducts();
      const remaining = products.filter((p) => p.id !== id);
      if (remaining.length === products.length) return sendJson(res, { ok: false, error: "Product not found." }, 404);
      writeProducts(remaining);
      return sendJson(res, { ok: true, products: remaining });
    }
    return sendJson(res, { ok: false, error: "Method not allowed." }, 405);
  }

  if (route === "/api/upload" && method === "POST") {
    if (!isAdmin(req)) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
    const type = String(req.headers["content-type"] || "").split(";")[0].trim();
    const extMap = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
    const ext = extMap[type];
    if (!ext) return sendJson(res, { ok: false, error: "Only JPEG, PNG, WebP or GIF images can be uploaded." }, 400);
    let bytes;
    try {
      bytes = await readBody(req, 6 * 1024 * 1024);
    } catch {
      return sendJson(res, { ok: false, error: "The image is too large (max 6 MB)." }, 413);
    }
    if (!bytes.length) return sendJson(res, { ok: false, error: "The uploaded image is empty." }, 400);
    ensureDir(UPLOAD_DIR);
    const key = "u" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    fs.writeFileSync(path.join(UPLOAD_DIR, key), bytes);
    return sendJson(res, { ok: true, url: "/uploads/" + key });
  }

  if (route === "/api/content") {
    const page = (url.searchParams.get("page") || "").trim();
    const contentFile = (p) => path.join(DATA_DIR, "content-" + p + ".json");

    if (method === "GET") {
      if (!CONTENT_PAGES.includes(page)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      let data = null;
      try {
        data = JSON.parse(fs.readFileSync(contentFile(page), "utf8"));
      } catch {
        try {
          data = JSON.parse(fs.readFileSync(path.join(SEED_DATA_DIR, "content-" + page + ".json"), "utf8"));
        } catch {
          data = null;
        }
      }
      return sendJson(res, { ok: true, page, data });
    }
    if (!isAdmin(req)) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
    if (method === "PUT") {
      const body = await readJsonBody(req);
      const target = body && typeof body.page === "string" ? body.page : page;
      if (!CONTENT_PAGES.includes(target)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
        return sendJson(res, { ok: false, error: "Invalid content data." }, 400);
      }
      ensureDir(DATA_DIR);
      fs.writeFileSync(contentFile(target), JSON.stringify(body.data, null, 2));
      return sendJson(res, { ok: true, page: target, data: body.data });
    }
    if (method === "DELETE") {
      if (!CONTENT_PAGES.includes(page)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      try { fs.unlinkSync(contentFile(page)); } catch { /* ignore */ }
      return sendJson(res, { ok: true, page });
    }
    return sendJson(res, { ok: false, error: "Method not allowed." }, 405);
  }

  if (route.startsWith("/api/media/") && method === "GET") {
    const key = decodeURIComponent(route.slice("/api/media/".length));
    if (!/^[A-Za-z0-9._-]+$/.test(key)) return sendJson(res, { ok: false, error: "Not found." }, 404);
    const file = path.join(UPLOAD_DIR, key);
    if (!fs.existsSync(file)) return sendJson(res, { ok: false, error: "Not found." }, 404);
    res.writeHead(200, {
      "content-type": MIME[path.extname(key).toLowerCase()] || "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
    });
    fs.createReadStream(file).pipe(res);
    return;
  }

  return sendJson(res, { ok: false, error: "Not found." }, 404);
}

function serveStatic(req, res, url) {
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { "content-type": "text/plain" });
    res.end("Bad request");
    return;
  }
  if (rel === "/") rel = "/index.html";
  const parts = rel.split("/").filter(Boolean);
  // Hide the server code, package files and local secrets.
  if (
    parts.some((p) => p.startsWith(".")) ||
    parts[0] === "server.mjs" ||
    parts[0] === "package.json" ||
    parts[0] === "package-lock.json" ||
    parts[0] === "node_modules"
  ) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  // Uploaded photos live on the storage disk, not in the project folder.
  let baseDir = ROOT;
  let relPath = rel;
  if (parts[0] === "uploads") {
    baseDir = UPLOAD_DIR;
    relPath = "/" + parts.slice(1).join("/");
  }
  const file = path.normalize(path.join(baseDir, relPath));
  if (!file.startsWith(baseDir + path.sep) && file !== baseDir) {
    res.writeHead(403, { "content-type": "text/plain" });
    res.end("Forbidden");
    return;
  }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      "content-type": MIME[ext] || "application/octet-stream",
      "cache-control": ext === ".html" || ext === ".js" || ext === ".css" || ext === ".json" ? "no-store" : "public, max-age=3600",
    });
    if (req.method === "HEAD") { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://" + HOST + ":" + PORT);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "content-type": "text/plain" });
      res.end("Method not allowed");
      return;
    }
    serveStatic(req, res, url);
  } catch (err) {
    console.error("Server error:", err);
    if (!res.headersSent) sendJson(res, { ok: false, error: "Server error." }, 500);
    else res.end();
  }
});

ensureDir(UPLOAD_DIR);
server.listen(PORT, HOST, () => {
  const hasSaved = fs.existsSync(AUTH_FILE);
  const shownHost = HOST === "0.0.0.0" || HOST === "::" ? "localhost" : HOST;
  console.log("Perfect Mark Technology - server is running on " + HOST + ":" + PORT);
  console.log("Site:  http://" + shownHost + ":" + PORT + "/");
  console.log("Admin: http://" + shownHost + ":" + PORT + "/admin.html");
  console.log("Admin password: " + (hasSaved ? "(your saved password)" : DEFAULT_PASSWORD));
  console.log("Recovery key:   " + RECOVERY_KEY);
  console.log("Press Ctrl+C to stop.");
});
