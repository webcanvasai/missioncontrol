# Mission Control API

REST API for Mission Control - serves ticket data from Obsidian markdown files.

## Quick Start

```bash
# Start the API server
npm run api

# Or directly
node api.js
```

The API runs on **http://localhost:3001** by default.

WebSocket server runs on **port 3002** for real-time updates.

## Endpoints

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "tickets": 35,
  "projects": 3,
  "timestamp": "2026-02-04T05:47:31.782Z"
}
```

### List Tickets

```http
GET /api/tickets
GET /api/tickets?status=done
GET /api/tickets?project=Grapevine
GET /api/tickets?priority=high
```

**Query Parameters:**
- `status` - Filter by status (backlog, groomed, todo, in-progress, done)
- `project` - Filter by project name
- `priority` - Filter by priority (low, medium, high)

**Response:**
```json
{
  "tickets": [...],
  "total": 35
}
```

### Get Single Ticket

```http
GET /api/tickets/:id
```

**Example:**
```bash
curl http://localhost:3001/api/tickets/TICK-001
```

**Response:**
```json
{
  "id": "TICK-001",
  "title": "Fix image caching in Grapevine FollowedJobCard",
  "status": "groomed",
  "priority": "high",
  "project": "Grapevine",
  "createdAt": "2026-02-02T04:54:00Z",
  "updatedAt": "2026-02-03T12:12:00Z",
  "description": "**Problem:**\nFollowedJobCard.tsx imports..."
}
```

### Create Ticket

```http
POST /api/tickets
Content-Type: application/json

{
  "title": "New feature request",
  "description": "Full markdown description...",
  "status": "backlog",
  "priority": "medium",
  "project": "Mission Control"
}
```

**Response:**
```json
{
  "id": "TICK-036",
  "title": "New feature request",
  "status": "backlog",
  "priority": "medium",
  "project": "Mission Control",
  "createdAt": "2026-02-04T05:50:00Z",
  "updatedAt": "2026-02-04T05:50:00Z"
}
```

### Update Ticket

```http
PUT /api/tickets/:id
Content-Type: application/json

{
  "status": "done",
  "description": "Updated description..."
}
```

**Response:**
```json
{
  "id": "TICK-001",
  "title": "Fix image caching in Grapevine FollowedJobCard",
  "status": "done",
  ...
}
```

### Delete Ticket

```http
DELETE /api/tickets/:id
```

**Response:**
```json
{
  "message": "Ticket deleted"
}
```

### List Projects

```http
GET /api/projects
```

**Response:**
```json
{
  "projects": [
    {
      "name": "Mission Control",
      "description": "..."
    }
  ],
  "total": 3
}
```

### Get Statistics

```http
GET /api/stats
```

**Response:**
```json
{
  "total": 35,
  "byStatus": {
    "done": 8,
    "groomed": 20,
    "in-progress": 1,
    "backlog": 6
  },
  "byPriority": {
    "high": 15,
    "medium": 18,
    "low": 2
  },
  "byProject": {
    "Mission Control": 20,
    "Grapevine": 10,
    "Optrader": 5
  }
}
```

## WebSocket

Connect to `ws://localhost:3002` for real-time updates.

**Message Format:**
```json
{
  "type": "tickets_update",
  "tickets": [...]
}
```

Broadcasts automatically when:
- Ticket file is created
- Ticket file is modified
- Ticket file is deleted

## Data Storage

Tickets are stored in **Obsidian markdown files** at:
```
~/Kolenko/Mission Control/tickets/TICK-XXX.md
```

**File Format:**
```markdown
---
id: TICK-001
title: Fix image caching
status: groomed
priority: high
project: Grapevine
createdAt: '2026-02-02T04:54:00Z'
updatedAt: '2026-02-03T12:12:00Z'
---

**Problem:**
Description in markdown...

**Solution:**
Full markdown body...
```

## File Watcher

The API watches the Obsidian vault and automatically:
- Reloads tickets when files change
- Broadcasts updates to WebSocket clients
- Logs all file system events

## Sync Script

Sync `tickets.json` to Obsidian markdown files:

```bash
npm run sync

# Or directly
node sync-to-obsidian.js
```

## Environment Variables

- `API_PORT` - API server port (default: 3001)
- `WS_PORT` - WebSocket port (default: 3002)

## Tech Stack

- **Express** - HTTP server
- **gray-matter** - Frontmatter parsing
- **chokidar** - File watching
- **ws** - WebSocket server
- **cors** - CORS support

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200` - Success
- `201` - Created
- `404` - Not found
- `500` - Server error

## Notes

- API reads from Obsidian vault (single source of truth)
- tickets.json becomes a cache
- File watcher ensures real-time sync
- Supports full CRUD operations
- Ready for React Native mobile app
