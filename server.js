import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config();

const app = express();

const {
  SPOTIFY_CLIENT_ID,
  SPOTIFY_CLIENT_SECRET,
  REDIRECT_URI,
  TRACK_ID,
  SOUNDCLOUD_SECRET_URL,
  PORT = 3000,
} = process.env;

app.get("/", (req, res) => {
  res.send(`<h1>Presave to Unlock — 4FREE</h1>
  <p><a href="/login">Presave on Spotify & Unlock</a></p>`);
});

app.get("/login", (req, res) => {
  const scopes = "user-library-modify";
  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", SPOTIFY_CLIENT_ID);
  url.searchParams.set("scope", scopes);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  res.redirect(url.toString());
});

app.get("/callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send("Missing code");

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Authorization": "Basic " + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

 const saveRes = await fetch(
  `https://api.spotify.com/v1/me/albums?ids=${TRACK_ID}`,
  {
    method: "PUT",
    headers: { Authorization: "Bearer " + accessToken },
  }
);

console.log("Album save response:", saveRes.status);

  res.redirect(SOUNDCLOUD_SECRET_URL);
});

app.listen(PORT, () => console.log("Server running at http://127.0.0.1:" + PORT));

