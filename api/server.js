/**
 * api/server.js
 * Vercel serverless function — acts as a bare/HTTP proxy for Ultraviolet.
 * Handles CORS and forwards requests to the target URL encoded in the path.
 */

const Ultraviolet = require("@titaniumnetwork-dev/ultraviolet");

// XOR codec (matches uv.config.js)
function xorDecode(str) {
  const decoded = decodeURIComponent(str);
  return decoded
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) ^ 2))
    .join("");
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, HEAD",
  "Access-Control-Expose-Headers": "*",
};

module.exports = async (req, res) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  try {
    // Extract encoded URL from path: /service/<encoded>
    const prefix = "/service/";
    const rawPath = req.url || "/";
    if (!rawPath.startsWith(prefix)) {
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end("Bad request: missing prefix");
      return;
    }

    const encoded = rawPath.slice(prefix.length).split("?")[0];
    const targetUrl = xorDecode(encoded);

    if (!targetUrl || !targetUrl.startsWith("http")) {
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end("Bad request: invalid target URL");
      return;
    }

    // Rebuild query string
    const qIdx = rawPath.indexOf("?");
    const query = qIdx !== -1 ? rawPath.slice(qIdx) : "";
    const fullTarget = targetUrl + query;

    // Forward headers, stripping problematic ones
    const forwardHeaders = {};
    const skipHeaders = new Set([
      "host", "connection", "x-forwarded-for", "x-real-ip",
      "x-vercel-id", "x-vercel-forwarded-for", "x-vercel-deployment-url",
      "cdn-loop", "cf-connecting-ip", "cf-ray",
    ]);

    for (const [k, v] of Object.entries(req.headers)) {
      if (!skipHeaders.has(k.toLowerCase())) {
        forwardHeaders[k] = v;
      }
    }
    forwardHeaders["host"] = new URL(fullTarget).host;

    // Collect request body
    let body = null;
    if (req.method !== "GET" && req.method !== "HEAD") {
      body = await new Promise((resolve) => {
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => resolve(Buffer.concat(chunks)));
      });
    }

    const fetch = (await import("node-fetch")).default;
    const response = await fetch(fullTarget, {
      method: req.method,
      headers: forwardHeaders,
      body: body || undefined,
      redirect: "follow",
    });

    // Build response headers
    const responseHeaders = { ...CORS_HEADERS };
    response.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (
        lower !== "content-encoding" &&
        lower !== "transfer-encoding" &&
        lower !== "connection"
      ) {
        responseHeaders[key] = value;
      }
    });

    res.writeHead(response.status, responseHeaders);
    const buffer = await response.buffer();
    res.end(buffer);
  } catch (err) {
    console.error("[proxy error]", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain", ...CORS_HEADERS });
    }
    res.end(`Proxy error: ${err.message}`);
  }
};
