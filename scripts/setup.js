#!/usr/bin/env node
/**
 * Setup script - downloads Ultraviolet static files
 * Run: node scripts/setup.js
 */

const https = require("https");
const fs = require("fs");
const path = require("path");

const UV_VERSION = "3.2.2";
const UV_CDN = `https://unpkg.com/@titaniumnetwork-dev/ultraviolet@${UV_VERSION}/dist`;

const files = [
  { url: `${UV_CDN}/uv.bundle.js`, dest: "public/uv/uv.bundle.js" },
  { url: `${UV_CDN}/uv.bundle.js.map`, dest: "public/uv/uv.bundle.js.map" },
  { url: `${UV_CDN}/uv.handler.js`, dest: "public/uv/uv.handler.js" },
  { url: `${UV_CDN}/uv.sw.js`, dest: "public/uv/uv.sw.js" },
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const destPath = path.join(__dirname, "..", dest);
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const file = fs.createWriteStream(destPath);
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        return download(res.headers.location, dest).then(resolve).catch(reject);
      }
      res.pipe(file);
      file.on("finish", () => {
        file.close();
        console.log(`✅ Downloaded: ${dest}`);
        resolve();
      });
    }).on("error", (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

(async () => {
  console.log("⬇️  Downloading Ultraviolet files...\n");
  for (const f of files) {
    try {
      await download(f.url, f.dest);
    } catch (e) {
      console.error(`❌ Failed: ${f.dest} - ${e.message}`);
    }
  }
  console.log("\n✨ Setup complete!");
})();
