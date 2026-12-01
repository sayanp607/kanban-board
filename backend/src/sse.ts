import { Response } from "express";
import { BoardEvent } from "./types.js";

interface SseClient {
  id: string;
  res: Response;
}

class SseManager {
  private clients: Map<string, SseClient> = new Map();

  addClient(id: string, res: Response): void {
    // Set headers for SSE stream
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // disables buffering for Nginx reverse proxies
    res.flushHeaders?.();

    this.clients.set(id, { id, res });

    // Send initial connection event with current online count
    res.write(
      `data: ${JSON.stringify({
        type: "CONNECTED",
        clientId: id,
        onlineCount: this.clients.size,
      })}\n\n`
    );

    console.log(`[SSE] Client connected: ${id}. Active clients: ${this.clients.size}`);
    this.broadcast({ type: "PRESENCE", onlineCount: this.clients.size });
  }

  removeClient(id: string): void {
    if (this.clients.has(id)) {
      this.clients.delete(id);
      console.log(`[SSE] Client disconnected: ${id}. Active clients: ${this.clients.size}`);
      this.broadcast({ type: "PRESENCE", onlineCount: this.clients.size });
    }
  }

  broadcast(event: BoardEvent): void {
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.write(payload);
      } catch (err) {
        console.error(`[SSE] Error writing to client ${id}, removing:`, err);
        this.clients.delete(id);
      }
    }
  }

  // Periodic heartbeat every 20 seconds to prevent connection timeouts
  startHeartbeat(intervalMs: number = 20000): NodeJS.Timeout {
    return setInterval(() => {
      for (const [id, client] of this.clients.entries()) {
        try {
          client.res.write(": heartbeat\n\n");
        } catch {
          this.clients.delete(id);
        }
      }
    }, intervalMs);
  }
}

export const sseManager = new SseManager();
sseManager.startHeartbeat();
