import express from "express";
import cors from "cors";
import path from "node:path";
import { router } from "./routes.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-client-id", "x-simulate-failure"],
  })
);

app.use(express.json());

// API Routes
app.use("/api", router);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Production: serve built frontend if available
const frontendDist = path.resolve(process.cwd(), "../frontend/dist");
app.use(express.static(frontendDist));

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(frontendDist, "index.html"), (err) => {
    if (err) {
      // If frontend isn't built yet, return simple API status
      res.status(200).send("Kanban Backend is running. Frontend dist not found.");
    }
  });
});

app.listen(PORT, () => {
  console.log(`[Server] Collaborative Kanban Backend listening on port ${PORT}`);
  console.log(`[Server] Health check available at http://localhost:${PORT}/health`);
  console.log(`[Server] Board API at http://localhost:${PORT}/api/board`);
  console.log(`[Server] SSE events stream at http://localhost:${PORT}/api/events`);
});
