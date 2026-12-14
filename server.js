
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import {
  FixedWindowCounter,
  SlidingWindowCounter,
  TokenBucket
} from "./APIRate.js";
import { createFoodRouter } from "./foodDemo.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());

// Configuration
const LIMIT = 5;
const WINDOW_SECONDS = 10;

// Create algorithm instances
const algorithms = {
  fixed: new FixedWindowCounter(LIMIT, WINDOW_SECONDS),

  sliding: new SlidingWindowCounter(LIMIT, WINDOW_SECONDS),

  token: new TokenBucket(
    LIMIT,
    LIMIT / WINDOW_SECONDS
  )
};

// Statistics for each client and algorithm
const statistics = new Map();

// Generate a unique statistics key
function getKey(clientId, algorithm) {
  return `${algorithm}:${clientId}`;
}

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "Server is running",
    message: "API Rate Manager is ready"
  });
});

// Get available algorithms and configuration
app.get("/api/config", (req, res) => {
  res.json({
    limit: LIMIT,
    windowSeconds: WINDOW_SECONDS,
    algorithms: Object.keys(algorithms)
  });
});

// Handle incoming client requests
app.post("/api/request", (req, res) => {
  const { clientId, algorithm } = req.body;

  // Validate input
  if (!clientId || !algorithm) {
    return res.status(400).json({
      error: "clientId and algorithm are required"
    });
  }

  if (!algorithms[algorithm]) {
    return res.status(400).json({
      error: "Invalid algorithm. Use fixed, sliding or token."
    });
  }

  // Apply selected rate limiter
  const result = algorithms[algorithm].allowRequest(
    clientId
  );

  const key = getKey(clientId, algorithm);

  // Initialize statistics
  if (!statistics.has(key)) {
    statistics.set(key, {
      clientId,
      algorithm,
      totalRequests: 0,
      allowedRequests: 0,
      blockedRequests: 0
    });
  }

  const stats = statistics.get(key);

  // Update statistics
  stats.totalRequests++;

  if (result.allowed) {
    stats.allowedRequests++;
  } else {
    stats.blockedRequests++;
  }

  // Send response
  res.status(result.allowed ? 200 : 429).json({
    clientId,
    algorithm,
    status: result.allowed ? "ALLOWED" : "BLOCKED",
    allowed: result.allowed,
    remaining: result.remaining,
    statistics: stats
  });
});

// Get statistics
app.get("/api/stats", (req, res) => {
  const { clientId, algorithm } = req.query;

  let result = Array.from(statistics.values());

  if (clientId) {
    result = result.filter(
      item => item.clientId === clientId
    );
  }

  if (algorithm) {
    result = result.filter(
      item => item.algorithm === algorithm
    );
  }

  res.json({
    totalClients: new Set(
      result.map(item => item.clientId)
    ).size,
    statistics: result
  });
});

// Reset a client's rate limiter and statistics
app.post("/api/reset", (req, res) => {
  const { clientId, algorithm } = req.body;

  if (!clientId || !algorithm) {
    return res.status(400).json({
      error: "clientId and algorithm are required"
    });
  }

  if (!algorithms[algorithm]) {
    return res.status(400).json({
      error: "Invalid algorithm"
    });
  }

  // Remove the client's algorithm state
  const limiter = algorithms[algorithm];

  if (algorithm === "token") {
    limiter.buckets.delete(clientId);
  } else {
    limiter.restaurants.delete(clientId);
  }

  // Remove statistics
  statistics.delete(getKey(clientId, algorithm));

  res.json({
    message: "Client rate limit and statistics reset successfully",
    clientId,
    algorithm
  });
});

// Mount food-ordering demo routes using the existing rate-limiter instances
app.use(
  "/api/food",
  createFoodRouter(algorithms, {
    limit: LIMIT,
    windowSeconds: WINDOW_SECONDS
  })
);

// Serve frontend dashboards directly when visiting http://localhost:3000
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use(express.static(__dirname));

// Start server
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`API Rate Manager running at http://localhost:${PORT}`);
});

server.on("error", err => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the existing server on port ${PORT} before starting ApiRateManager.`
    );
    process.exit(1);
  }
  throw err;
});
