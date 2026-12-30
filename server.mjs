// Local server for the Perfect Mark Technology site.
// Run: node server.mjs   (or: npm start)
// Open: http://localhost:8888  and  http://localhost:8888/admin.html

import http from "node:http";
import crypto from "node:crypto";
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

// Free cloud mode: when GITHUB_REPO and GITHUB_TOKEN are set, saved data goes to the
// GitHub repo (products, photos, password hash) because free hosts have no disk.
const GH_REPO = process.env.GITHUB_REPO || "";
const GH_TOKEN = process.env.GITHUB_TOKEN || "";
const GH_BRANCH = process.env.GITHUB_BRANCH || "main";
const USE_GH = !!(GH_REPO && GH_TOKEN);

async function ghRequest(method, apiPath, opts = {}) {
  const headers = {
    authorization: "Bearer " + GH_TOKEN,
    "user-agent": "perfectmarktechnology-site",
    accept: opts.raw ? "application/vnd.github.raw" : "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };
  if (opts.body) headers["content-type"] = "application/json";
  const r = await fetch("https://api.github.com/repos/" + GH_REPO + apiPath, {
    method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (opts.raw) return r.status === 404 ? null : r;
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("GitHub API error " + r.status + " on " + method + " " + apiPath);
  return r.json();
}
async function ghReadText(filePath) {
  const r = await ghRequest("GET", "/contents/" + filePath + "?ref=" + encodeURIComponent(GH_BRANCH), { raw: true });
  if (!r) return null;
  if (!r.ok) throw new Error("GitHub API error " + r.status + " on read " + filePath);
  return r.text();
}
async function ghWriteBase64(filePath, base64, message) {
  const existing = await ghRequest("GET", "/contents/" + filePath + "?ref=" + encodeURIComponent(GH_BRANCH));
  const body = { message, content: base64, branch: GH_BRANCH };
  if (existing && existing.sha) body.sha = existing.sha;
  return ghRequest("PUT", "/contents/" + filePath, { body });
}
async function ghWriteText(filePath, text, message) {
  return ghWriteBase64(filePath, Buffer.from(text, "utf8").toString("base64"), message);
}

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

function safeEqual(a, b) {
  const ab = Buffer.from(String(a == null ? "" : a));
  const bb = Buffer.from(String(b == null ? "" : b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function hashPassword(password, salt) {
  return crypto.createHash("sha256").update(salt + ":" + password).digest("hex");
}

async function readAuth() {
  let raw = null;
  if (USE_GH) {
    raw = await ghReadText("data/admin-auth.json");
  } else {
    try {
      raw = fs.readFileSync(AUTH_FILE, "utf8");
    } catch {
      raw = null;
    }
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

async function verifyPassword(given) {
  if (typeof given !== "string" || !given) return false;
  const saved = await readAuth();
  if (saved && saved.hash && saved.salt) return safeEqual(hashPassword(given, String(saved.salt)), String(saved.hash));
  if (saved && typeof saved.password === "string" && saved.password) return safeEqual(given, saved.password);
  return safeEqual(given, DEFAULT_PASSWORD);
}

async function savePassword(next) {
  const salt = crypto.randomBytes(16).toString("hex");
  const text = JSON.stringify({ salt, hash: hashPassword(next, salt) }, null, 2);
  if (USE_GH) {
    await ghWriteText("data/admin-auth.json", text, "Change admin password");
    return;
  }
  ensureDir(LOCAL_DIR);
  fs.writeFileSync(AUTH_FILE, text);
}

async function isAdmin(req) {
  return verifyPassword(String(req.headers["x-admin-key"] || ""));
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

async function readProducts() {
  let raw = null;
  if (USE_GH) raw = await ghReadText("data/products.json");
  if (raw == null) {
    // First run: use the product list bundled in the project.
    try {
      raw = fs.readFileSync(PRODUCTS_FILE, "utf8");
    } catch {
      try {
        raw = fs.readFileSync(path.join(SEED_DATA_DIR, "products.json"), "utf8");
      } catch {
        return [];
      }
    }
  }
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function writeProducts(list) {
  const text = JSON.stringify(list, null, 2);
  if (USE_GH) {
    await ghWriteText("data/products.json", text, "Update machines");
    return;
  }
  ensureDir(DATA_DIR);
  fs.writeFileSync(PRODUCTS_FILE, text);
}

async function readContent(page) {
  const name = "content-" + page + ".json";
  let raw = null;
  if (USE_GH) {
    raw = await ghReadText("data/" + name);
  } else {
    try {
      raw = fs.readFileSync(path.join(DATA_DIR, name), "utf8");
    } catch {
      raw = null;
    }
  }
  if (raw == null) {
    try {
      raw = fs.readFileSync(path.join(SEED_DATA_DIR, name), "utf8");
    } catch {
      return null;
    }
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeContent(page, data) {
  const name = "content-" + page + ".json";
  const text = JSON.stringify(data, null, 2);
  if (USE_GH) {
    await ghWriteText("data/" + name, text, "Update " + page + " page content");
    return;
  }
  ensureDir(DATA_DIR);
  fs.writeFileSync(path.join(DATA_DIR, name), text);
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
    if (await verifyPassword(pass)) return sendJson(res, { ok: true });
    return sendJson(res, { ok: false, error: "Incorrect password." }, 401);
  }

  if (route === "/api/password" && method === "POST") {
    const body = await readJsonBody(req);
    const action = String((body && body.action) || "");
    const next = String((body && body.next) || "");
    if (next.length < 6) return sendJson(res, { ok: false, error: "New password must be at least 6 characters." }, 400);
    if (next.length > 100) return sendJson(res, { ok: false, error: "New password is too long." }, 400);
    if (action === "change") {
      if (!(await isAdmin(req))) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
      await savePassword(next);
      return sendJson(res, { ok: true });
    }
    if (action === "reset") {
      const given = String((body && body.recovery) || "");
      if (!safeEqual(given, RECOVERY_KEY)) return sendJson(res, { ok: false, error: "Recovery key is wrong." }, 401);
      await savePassword(next);
      return sendJson(res, { ok: true });
    }
    return sendJson(res, { ok: false, error: "Unknown action." }, 400);
  }

  if (route === "/api/products") {
    if (method === "GET") return sendJson(res, { ok: true, products: await readProducts() });
    if (!(await isAdmin(req))) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);

    if (method === "POST") {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, { ok: false, error: "Invalid request body." }, 400);
      if (Array.isArray(body.seed)) {
        const products = body.seed.map(normalizeProduct);
        await writeProducts(products);
        return sendJson(res, { ok: true, products, imported: products.length });
      }
      const products = await readProducts();
      const product = normalizeProduct(body);
      if (!product.name) return sendJson(res, { ok: false, error: "Product name is required." }, 400);
      if (products.some((p) => p.id === product.id)) {
        return sendJson(res, { ok: false, error: "A product with this id already exists." }, 409);
      }
      products.push(product);
      await writeProducts(products);
      return sendJson(res, { ok: true, products });
    }

    if (method === "PUT") {
      const body = await readJsonBody(req);
      if (!body) return sendJson(res, { ok: false, error: "Invalid request body." }, 400);
      const id = String(body.id || "");
      const products = await readProducts();
      const index = products.findIndex((p) => p.id === id);
      if (index === -1) return sendJson(res, { ok: false, error: "Product not found." }, 404);
      const updated = normalizeProduct({ ...products[index], ...body, id });
      if (!updated.name) return sendJson(res, { ok: false, error: "Product name is required." }, 400);
      products[index] = updated;
      await writeProducts(products);
      return sendJson(res, { ok: true, products });
    }

    if (method === "DELETE") {
      const id = url.searchParams.get("id") || "";
      const products = await readProducts();
      const remaining = products.filter((p) => p.id !== id);
      if (remaining.length === products.length) return sendJson(res, { ok: false, error: "Product not found." }, 404);
      await writeProducts(remaining);
      return sendJson(res, { ok: true, products: remaining });
    }
    return sendJson(res, { ok: false, error: "Method not allowed." }, 405);
  }

  if (route === "/api/upload" && method === "POST") {
    if (!(await isAdmin(req))) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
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
    const key = "u" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    if (USE_GH) {
      await ghWriteBase64("uploads/" + key, bytes.toString("base64"), "Upload photo " + key);
    } else {
      ensureDir(UPLOAD_DIR);
      fs.writeFileSync(path.join(UPLOAD_DIR, key), bytes);
    }
    return sendJson(res, { ok: true, url: "/uploads/" + key });
  }

  if (route === "/api/content") {
    const page = (url.searchParams.get("page") || "").trim();
    const contentFile = (p) => path.join(DATA_DIR, "content-" + p + ".json");

    if (method === "GET") {
      if (!CONTENT_PAGES.includes(page)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      const data = await readContent(page);
      return sendJson(res, { ok: true, page, data });
    }
    if (!(await isAdmin(req))) return sendJson(res, { ok: false, error: "Incorrect admin password." }, 401);
    if (method === "PUT") {
      const body = await readJsonBody(req);
      const target = body && typeof body.page === "string" ? body.page : page;
      if (!CONTENT_PAGES.includes(target)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
        return sendJson(res, { ok: false, error: "Invalid content data." }, 400);
      }
      await writeContent(target, body.data);
      return sendJson(res, { ok: true, page: target, data: body.data });
    }
    if (method === "DELETE") {
      if (!CONTENT_PAGES.includes(page)) return sendJson(res, { ok: false, error: "Unknown page." }, 400);
      if (!USE_GH) {
        try { fs.unlinkSync(contentFile(page)); } catch { /* ignore */ }
      }
      return sendJson(res, { ok: true, page });
    }
    return sendJson(res, { ok: false, error: "Method not allowed." }, 405);
  }

  if (route.startsWith("/api/media/") && method === "GET") {
    const key = decodeURIComponent(route.slice("/api/media/".length));
    if (!/^[A-Za-z0-9._-]+$/.test(key)) return sendJson(res, { ok: false, error: "Not found." }, 404);
    const file = path.join(UPLOAD_DIR, key);
    if (fs.existsSync(file)) {
      res.writeHead(200, {
        "content-type": MIME[path.extname(key).toLowerCase()] || "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
      });
      fs.createReadStream(file).pipe(res);
      return;
    }
    if (USE_GH) {
      const r = await ghRequest("GET", "/contents/uploads/" + key + "?ref=" + encodeURIComponent(GH_BRANCH), { raw: true });
      if (r && r.ok) {
        res.writeHead(200, {
          "content-type": MIME[path.extname(key).toLowerCase()] || "application/octet-stream",
          "cache-control": "public, max-age=31536000, immutable",
        });
        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
    }
    return sendJson(res, { ok: false, error: "Not found." }, 404);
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
    // Cloud mode: uploaded photos are stored in the GitHub repo, not on a disk.
    if (USE_GH && url.pathname.startsWith("/uploads/")) {
      let key = "";
      try {
        key = decodeURIComponent(url.pathname.slice("/uploads/".length));
      } catch {
        key = "";
      }
      if (!/^[A-Za-z0-9._-]+$/.test(key)) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      const r = await ghRequest("GET", "/contents/uploads/" + key + "?ref=" + encodeURIComponent(GH_BRANCH), { raw: true });
      if (!r || !r.ok) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      const bytes = Buffer.from(await r.arrayBuffer());
      res.writeHead(200, {
        "content-type": MIME[path.extname(key).toLowerCase()] || "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
      });
      res.end(req.method === "HEAD" ? undefined : bytes);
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
  const hasSaved = USE_GH || fs.existsSync(AUTH_FILE);
  const shownHost = HOST === "0.0.0.0" || HOST === "::" ? "localhost" : HOST;
  console.log("Perfect Mark Technology - server is running on " + HOST + ":" + PORT);
  console.log("Site:  http://" + shownHost + ":" + PORT + "/");
  console.log("Admin: http://" + shownHost + ":" + PORT + "/admin.html");
  console.log("Storage: " + (USE_GH ? "GitHub repo " + GH_REPO : STORE_DIR));
  console.log("Admin password: " + (hasSaved ? "(your saved password or ADMIN_PASSWORD)" : DEFAULT_PASSWORD));
  console.log("Recovery key:   " + RECOVERY_KEY);
  console.log("Press Ctrl+C to stop.");
});
