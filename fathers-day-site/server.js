// ============================================================
// Backend: pure Node.js (no external dependencies required)
// Serves the static frontend AND a small REST API that
// persists guestbook "reasons" to a JSON file on disk.
//
// Run with:  node server.js
// Then open: http://localhost:3000
// ============================================================

const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_FILE = path.join(__dirname, 'data', 'reasons.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

// ---- Data helpers -------------------------------------------------

async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify({ reasons: [] }, null, 2));
  }
}

async function readReasons() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf-8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.reasons) ? parsed.reasons : [];
  } catch {
    return [];
  }
}

async function writeReasons(reasons) {
  await fs.writeFile(DATA_FILE, JSON.stringify({ reasons }, null, 2));
}

function sanitize(str, maxLen) {
  return String(str).trim().slice(0, maxLen);
}

function sendJSON(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// ---- Static file serving -------------------------------------------------

async function serveStatic(req, res, pathname) {
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

  // prevent path traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch (err) {
    // SPA-style fallback for unknown GET routes
    try {
      const fallback = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fallback);
    } catch (fallbackErr) {
      res.writeHead(404);
      res.end('Not found');
    }
  }
}

// ---- Request handler -------------------------------------------------

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  try {
    // --- API: GET /api/reasons ---
    if (pathname === '/api/reasons' && req.method === 'GET') {
      const reasons = await readReasons();
      return sendJSON(res, 200, { reasons });
    }

    // --- API: POST /api/reasons ---
    if (pathname === '/api/reasons' && req.method === 'POST') {
      const raw = await readRequestBody(req);
      let body;
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        return sendJSON(res, 400, { error: 'Invalid JSON.' });
      }

      const { author, reason } = body;
      if (!author || !reason || !String(author).trim() || !String(reason).trim()) {
        return sendJSON(res, 400, { error: 'Both name and reason are required.' });
      }

      const newEntry = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        author: sanitize(author, 40),
        reason: sanitize(reason, 280),
        createdAt: new Date().toISOString(),
      };

      const reasons = await readReasons();
      reasons.push(newEntry);
      await writeReasons(reasons);

      return sendJSON(res, 201, { reasons });
    }

    // --- API: DELETE /api/reasons/:id (optional moderation helper) ---
    if (pathname.startsWith('/api/reasons/') && req.method === 'DELETE') {
      const id = pathname.split('/').pop();
      const reasons = await readReasons();
      const filtered = reasons.filter((r) => r.id !== id);
      await writeReasons(filtered);
      return sendJSON(res, 200, { reasons: filtered });
    }

    // --- Static files / frontend ---
    if (req.method === 'GET') {
      return serveStatic(req, res, pathname);
    }

    res.writeHead(405);
    res.end('Method not allowed');
  } catch (err) {
    console.error('Server error:', err);
    sendJSON(res, 500, { error: 'Internal server error.' });
  }
});

server.listen(PORT, () => {
  console.log(`Father's Day tribute site running at http://localhost:${PORT}`);
});
