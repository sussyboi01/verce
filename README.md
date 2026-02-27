# Da Boi Browser 🌐

A web proxy browser powered by [Ultraviolet](https://github.com/titaniumnetwork-dev/Ultraviolet), deployable on Vercel.

## 🚀 Deploy to Vercel

### Option A — One-click (Vercel Button)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=YOUR_REPO_URL)

### Option B — Manual

**1. Install dependencies and download UV files**
```bash
npm install
node scripts/setup.js
```

**2. Deploy**
```bash
npx vercel --prod
```

That's it. The `scripts/setup.js` step downloads the Ultraviolet JS bundle, handler, and service worker files into `public/uv/`. These are required and are **not** committed to the repo (they're listed in `.gitignore`).

---

## 🗂 Project Structure

```
da-boi-browser/
├── api/
│   └── server.js          ← Vercel serverless proxy function
├── public/
│   ├── index.html         ← Da Boi Browser homepage
│   ├── sw.js              ← UV service worker
│   └── uv/
│       ├── uv.config.js   ← UV configuration (committed)
│       ├── uv.bundle.js   ← Downloaded by setup.js
│       ├── uv.handler.js  ← Downloaded by setup.js
│       └── uv.sw.js       ← Downloaded by setup.js
├── scripts/
│   └── setup.js           ← Downloads UV static files
├── vercel.json            ← Vercel routing config
└── package.json
```

## ⚙️ How it works

1. User types a URL or search query on the homepage.
2. The service worker (`/sw.js`) intercepts requests matching `/service/*`.
3. Ultraviolet XOR-encodes the target URL and the service worker rewrites/proxies the request.
4. The Vercel serverless function at `/api/server.js` acts as the bare HTTP relay for any requests the service worker can't handle directly.

## 🛠 Local development

```bash
npm install
node scripts/setup.js
node server.js   # or use `npx serve public` for static-only testing
```

> **Note:** Service workers require HTTPS or `localhost`.
