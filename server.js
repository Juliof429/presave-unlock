// server.js
import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Load env vars ---
const {
  SPOTIFY_CLIENT_ID,
  SPOTIFY_CLIENT_SECRET,
  REDIRECT_URI,            // e.g. http://127.0.0.1:3000/callback  (local)
                           // or   https://your-app.onrender.com/callback (live)
  TRACK_ID,                // <-- ALBUM ID in your case
  SOUNDCLOUD_SECRET_URL,   // your private SoundCloud link
  PORT
} = process.env;

// --- Serve static landing page from /public ---
// Put your index.html, styles.css, cover.jpg, etc. in a folder named "public" next to server.js
app.use(express.static(path.join(__dirname, "public")));

// --- OAuth: Send user to Spotify login/consent ---
app.get("/login", (req, res) => {
  const scopes = "user-library-modify";
  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", SPOTIFY_CLIENT_ID);
  url.searchParams.set("scope", scopes);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  res.redirect(url.toString());
});

// --- OAuth callback: exchange code, save ALBUM, redirect to SoundCloud ---
app.get("/callback", async (req, res) => {
  const code = req.query.code;
  console.log("Callback hit. Has code?", !!code);
  if (!code) return res.status(400).send("Missing code");

  // 1) Exchange authorization code -> access token
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Authorization":
        "Basic " + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  console.log("Token exchange status:", tokenRes.status);
  if (!tokenRes.ok) {
    const txt = await tokenRes.text();
    console.error("Token exchange failed:", txt);
    return res.status(400).send("Token exchange failed: " + txt);
    }

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;
  console.log("Access token received?", !!accessToken);

  // 2) Save ALBUM to the user's library
  // Note: You gave an ALBUM ID, so we call /me/albums (NOT /me/tracks)
  const saveRes = await fetch(
    `https://api.spotify.com/v1/me/albums?ids=${encodeURIComponent(TRACK_ID)}`,
    {
      method: "PUT",
      headers: { Authorization: "Bearer " + accessToken },
    }
  );
  console.log("Album save status:", saveRes.status);

  if (!saveRes.ok) {
    const txt = await saveRes.text();
    console.error("Save failed:", txt);
    return res.status(400).send("Save failed: " + txt);
  }

  // 3) Redirect to your private SoundCloud link
  console.log("Redirecting to SoundCloud secret link…");
  res.redirect(SOUNDCLOUD_SECRET_URL);
});

// --- Start server (works local + hosting) ---
const resolvedPort = Number(PORT) || 3000;
app.listen(resolvedPort, () => {
  console.log("Server running at http://127.0.0.1:" + resolvedPort);
});
