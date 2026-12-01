# Collaborative Kanban Board

[![CI](https://github.com/sayanp607/kanban-board/actions/workflows/ci.yml/badge.svg)](https://github.com/sayanp607/kanban-board/actions/workflows/ci.yml)

A real-time, multi-user Kanban board application designed with optimistic UI updates, Server-Sent Events (SSE) synchronization, conflict reconciliation, and instant state rollback upon network or API failure.

### Live Demos
- **Vercel + Render (HTTPS):** https://kanbanboard-khaki.vercel.app/ *(first load may take ~30s while the free Render backend wakes up)*
- **AWS EC2 (Docker Compose):** http://3.27.33.143/


---
### Demo Walkthrough
https://github.com/user-attachments/assets/fb3003b7-2d22-4368-9d8b-8ab40fdfcdb5

## 1. How to Install and Run the Project

### Option A: 1-Click with Docker Compose (Recommended)
Make sure Docker is installed and running on your machine:

```bash
# Clone the repository
git clone <your-repo-url>
cd assignment

# Build and start both Backend and Frontend containers
docker compose up --build
```

- **Frontend Application:** [http://localhost](http://localhost) (or [http://localhost:5173](http://localhost:5173))
- **Backend API & Health Check:** [http://localhost:3001/health](http://localhost:3001/health)
- **Board API:** [http://localhost:3001/api/board](http://localhost:3001/api/board)
- **SSE Stream:** [http://localhost:3001/api/events](http://localhost:3001/api/events)

---

### Option B: Local Development (Node.js & npm)
Requires **Node.js v20+** (v22 recommended):

```bash
# 1. Install dependencies for both backend and frontend
npm run install:all

# 2. Run Backend (Terminal 1)
npm run dev:backend
# Backend starts at http://localhost:3001

# 3. Run Frontend (Terminal 2)
npm run dev:frontend
# Vite dev server starts at http://localhost:5173
```

---

## 2. What is Complete and What is Not

### ✅ What is Complete
- **Board & Columns:** Four standardized columns in exact sequence: `Backlog`, `Todo`, `In Progress`, `Done`. Pre-populated with realistic tasks.
- **Drag and Drop:** Cross-column movement and intra-column reordering using `@hello-pangea/dnd`.
- **Lexorank / Fractional Positioning:** Calculates position via midpoint interpolation ($O(1)$ database updates instead of rewriting all column items).
- **Search & Multi-Filtering:**
  - Case-insensitive search by task title.
  - Priority filter (`all`, `low`, `medium`, `high`).
  - Assignee filter with dynamic population from existing tasks.
  - Seamless simultaneous compounding of search and both filters.
- **URL Query State Synchronization:** Search keywords, priority, and assignee filters are continuously synchronized with browser query parameters (`?search=...&priority=...&assignee=...`) and restored on page refresh or browser back/forward navigation.
- **Task Details Modal:**
  - Slide-over / modal dialog allowing complete editing of title, description, priority, assignee, and status.
  - Delete capability with confirmation.
- **Optimistic UI Updates & Snapshot Rollback:**
  - State updates synchronously before sending API requests.
  - Captures full pre-mutation snapshots.
  - Reverts cleanly and triggers a descriptive toast notification if the API call fails.
- **Real-Time Collaboration (`GET /api/events`):**
  - Continuous streaming using Server-Sent Events (SSE).
  - Broadcasts creation, updates, and deletions across all connected clients.
  - Heartbeat pulse every 20 seconds to prevent connection drops.
- **Interactive Failure Simulation (Chaos Toggle):**
  - Dedicated "Simulate 500 Error" toggle in the top navigation bar to test optimistic rollback visually on demand.
- **Containerization & Production Readiness:**
  - Production `Dockerfile` for Node.js backend.
  - Multi-stage `Dockerfile` with NGINX reverse-proxy for the frontend.
  - `docker-compose.yml` for unified execution.

### ⚠️ Scope & Future Enhancements (What is Not)
- **Database Scalability:** Uses SQLite via Node's native database engine (`node:sqlite`) for zero-dependency local execution. For large multi-region clusters, replacing SQLite with PostgreSQL / Supabase and Redis Pub/Sub would allow horizontal scaling across multiple backend instances.
- **User Authentication:** Relies on unique browser session IDs (`x-client-id`) rather than full JWT / OAuth authentication, per the machine coding specification.

---

## 3. How Optimistic Updates and Rollback Are Handled

1. **Snapshot Capture:** Prior to dispatching any mutation (drag-and-drop movement, editing task details, creation, or deletion), the application takes an immutable snapshot of the current board state (`tasksRef.current`).
2. **Synchronous UI Transition:** The local React state updates immediately:
   - For drag-and-drop: updates `status` and recalculated fractional `position`.
   - For task creation: injects an optimistic task placeholder with a temporary ID.
   - For edits: updates properties and refreshes local timestamp.
3. **Background Network Execution:** The network request (`PATCH`, `POST`, or `DELETE`) is sent asynchronously with an attached `x-client-id` header.
4. **Failure Interception & Rollback:**
   - If the network request fails (e.g., HTTP 500 or timeout), the `catch` block restores the exact pre-mutation state from the saved snapshot.
   - A non-blocking toast notification alerts the user: *"Action Failed (Rolled Back): [error message]"*.
   - If successful, the optimistic state is reconciled with the canonical server response.

---

## 4. How Real-Time Events Are Handled Without Overwriting Local Changes

In a collaborative Kanban board, naive event listeners can cause UI race conditions (e.g., card jumping back mid-drag or form fields resetting while typing). We mitigate this with a four-tier conflict strategy:

1. **Echo Cancellation via `x-client-id`:**
   - Every browser session initializes a unique `clientId` (persisted in `sessionStorage`).
   - All client mutations attach the `x-client-id` header.
   - The SSE broadcast passes `senderId` alongside event payloads.
   - When receiving an SSE event where `event.senderId === myClientId`, the client discards the echo because it has already applied the change optimistically.
2. **Active Interaction Lock (`activeEditingTaskIdRef`):**
   - While a user has a task modal open for editing, the task's ID is registered in an active ref lock.
   - Incoming SSE `TASK_UPDATED` events for that specific task are prevented from clobbering the user's active inputs.
3. **Last-Write-Wins Timestamp Reconciler (`updatedAt`):**
   - Every task maintains an ISO timestamp (`updatedAt`).
   - Remote updates are only committed to local state if `new Date(event.task.updatedAt) >= new Date(currentTask.updatedAt)`.
4. **Atomic Single-Row Updates via Fractional Indexing:**
   - Instead of shifting all item positions in a column upon reordering, the algorithm calculates a fractional position between neighboring cards.
   - This prevents cross-task position collisions between simultaneous movers.

---

## 5. Which Coding Agents Were Used

- **Antigravity (Google DeepMind):** Used as an AI pair programmer and technical architect for:
  - Scaffolding the React TypeScript and Node.js Express architecture.
  - Designing the Server-Sent Events (SSE) streaming protocol and connection manager.
  - Implementing fractional positioning logic and optimistic rollback state hooks.
  - Writing the multi-stage Docker configurations and NGINX reverse-proxy setup.

---

## 6. Architecture & API Reference

### Data Model (`Task`)
```typescript
type Task = {
  id: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  assignee: string;
  status: string;      // "Backlog" | "Todo" | "In Progress" | "Done"
  position: number;    // Fractional position within the column
  updatedAt: string;   // ISO timestamp
};
```

### Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/board` | Retrieves all columns and tasks sorted by position. |
| `POST` | `/api/tasks` | Creates a new task and broadcasts `TASK_CREATED` via SSE. |
| `PATCH` | `/api/tasks/:id` | Updates task fields/position and broadcasts `TASK_UPDATED`. |
| `DELETE` | `/api/tasks/:id` | Deletes a task and broadcasts `TASK_DELETED`. |
| `GET` | `/api/events` | SSE stream for real-time collaboration. |
| `POST` | `/api/chaos/toggle`| Dev endpoint to toggle simulated HTTP 500 error mode. |
