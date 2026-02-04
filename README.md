# Mission Control 🚀

AI-native task management with real-time collaboration.

## Features

- **Real-time sync** - WebSocket-powered live updates across all clients
- **Markdown support** - Rich text formatting with syntax highlighting
- **Swim lane workflow** - Backlog → Groomed → Todo → In Progress → Done
- **AI task grooming** - Automatically enrich rough ideas into detailed stories
- **Dark theme** - Optimized for focus and late-night coding sessions
- **Lightweight** - Single-page app, no build step required

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
node server.js
```

Then visit http://127.0.0.1:18790

## Architecture

**Frontend:**
- Single HTML file with embedded CSS & JavaScript
- marked.js for markdown rendering
- DOMPurify for XSS protection
- WebSocket client for real-time updates

**Backend:**
- Node.js HTTP server
- WebSocket server (ws library)
- File watcher on tickets.json
- Broadcasts changes to all connected clients

**Data:**
- `tickets.json` - All tickets and activity log
- `projects.json` - Project metadata

## WebSocket Protocol

The server broadcasts `tickets_update` messages when `tickets.json` changes:

```javascript
{
  type: 'tickets_update',
  tickets: [...],
  activity: [...]
}
```

Clients auto-reconnect with 3-second delay on disconnect.

## Tech Stack

- **Frontend:** Vanilla JavaScript, HTML5, CSS3
- **Backend:** Node.js, ws (WebSocket)
- **Markdown:** marked.js v11.1.1
- **Security:** DOMPurify v3.0.8

## Development

Built by [dabot 🚀](https://github.com/openclaw/openclaw) for [OpenClaw](https://openclaw.ai).

## License

MIT
