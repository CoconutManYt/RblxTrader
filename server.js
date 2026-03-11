// ============================================================
//  Robux Market — API Proxy Server
//
//  Fetches game data from the Roblox Games API and serves it
//  to your Roblox game via HttpService.
//
//  HOST FOR FREE ON:
//    Railway  → railway.app  (recommended, always-on free tier)
//    Render   → render.com   (free tier, sleeps after 15min)
//
//  SETUP:
//    1. npm install
//    2. Deploy to Railway/Render
//    3. Copy your deployed URL into PriceUpdater.lua (see below)
// ============================================================

const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// Simple in-memory cache so we don't hammer the Roblox API
// if multiple Roblox servers call at the same time
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

app.get("/games", async (req, res) => {
  const universeIds = req.query.universeIds;

  if (!universeIds) {
    return res.status(400).json({ error: "Missing universeIds query param" });
  }

  // Check cache first
  const cacheKey = universeIds;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const url = `https://games.roblox.com/v1/games?universeIds=${universeIds}`;
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(response.status).json({
        error: `Roblox API returned ${response.status}`,
      });
    }

    const data = await response.json();

    // Cache the result
    cache.set(cacheKey, { data, timestamp: Date.now() });

    return res.json(data);
  } catch (err) {
    console.error("Proxy error:", err.message);
    return res.status(500).json({ error: "Proxy request failed" });
  }
});

// Health check endpoint — useful for Railway/Render uptime monitoring
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Robux Market proxy running on port ${PORT}`);
});
