import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("activities.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    duration INTEGER NOT NULL, -- in minutes
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/activities", (req, res) => {
    const activities = db.prepare("SELECT * FROM activities ORDER BY timestamp DESC").all();
    res.json(activities);
  });

  app.post("/api/activities", (req, res) => {
    const { title, category, duration, notes } = req.body;
    const info = db.prepare(
      "INSERT INTO activities (title, category, duration, notes) VALUES (?, ?, ?, ?)"
    ).run(title, category, duration, notes);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/activities/:id", (req, res) => {
    db.prepare("DELETE FROM activities WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/stats", (req, res) => {
    const stats = db.prepare(`
      SELECT category, SUM(duration) as total_duration 
      FROM activities 
      GROUP BY category
    `).all();
    res.json(stats);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
