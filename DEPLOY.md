# Deploy your Tic-Tac-Toe online (no localhost needed)

Goal: get a public link like `https://ttt-multiplayer.onrender.com` that you and a
friend can open from any device. WebSockets work automatically over HTTPS (`wss://`).

You'll do two things: **(1) put the code on GitHub**, then **(2) connect it to a free host.**

---

## Step 1 — Put the code on GitHub

You need the `ttt-multiplayer` folder in a GitHub repository.

### Option A: Upload via the GitHub website (no tools)
1. Go to https://github.com/new and create a repo named `ttt-multiplayer` (Public is fine).
2. On the new repo page, click **"uploading an existing file"**.
3. Drag in everything from the `ttt-multiplayer` folder **except** `node_modules`
   (you need: `server.js`, `package.json`, `package-lock.json`, the `public/` folder,
   `Dockerfile`, `render.yaml`, `.gitignore`, `README.md`).
4. Click **Commit changes**.

### Option B: With git installed
```bash
cd ttt-multiplayer
git init
git add .
git commit -m "Multiplayer Tic-Tac-Toe"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ttt-multiplayer.git
git push -u origin main
```
(`node_modules` is ignored automatically by `.gitignore`.)

---

## Step 2 — Deploy on Render (free)

1. Go to https://render.com and sign up (you can sign in with GitHub).
2. Click **New +** → **Web Service**.
3. Connect your GitHub and pick the **ttt-multiplayer** repo.
4. Render auto-detects Node. Confirm these settings (the included `render.yaml`
   already sets them):
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance type:** Free
5. Click **Create Web Service**. Wait ~1–2 minutes for the build.
6. You'll get a public URL like `https://ttt-multiplayer.onrender.com`.

Open that link, click **Create a room**, share the code with a friend — done. 🎉

> Note: Render's free tier sleeps after inactivity, so the first load after a while
> may take ~30–50 seconds to wake up. That's normal.

---

## Alternative hosts (also free, same idea)

- **Railway** — https://railway.app → New Project → Deploy from GitHub repo.
  Start command `node server.js`. Gives you a public domain under Settings → Networking.
- **Fly.io** — uses the included `Dockerfile`. `fly launch` then `fly deploy`.

All three read `process.env.PORT` automatically, which the server already supports.

---

## Troubleshooting

- **No room code appears:** make sure you're opening the deployed **https URL**, not a
  local file. The page now shows an error toast if it can't reach the server.
- **Build fails:** confirm `package.json` and `package-lock.json` were uploaded and
  that `node_modules` was NOT committed.
- **Works but won't connect:** ensure the host exposes the web service publicly
  (Render does this automatically; on Railway click "Generate Domain").
