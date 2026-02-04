const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const WebSocket = require('ws');

const WORKSPACE = __dirname;
const PORT = process.env.PORT || 18790;

// Valid routes - all others serve the same SPA
const VALID_ROUTES = ['/', '/tasks', '/projects', '/memory', '/captures', '/docs', '/people'];

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url);
  const pathname = parsedUrl.pathname;
  
  // All routes serve the same HTML (SPA handles routing client-side)
  try {
    const tmpl = fs.readFileSync(path.join(WORKSPACE, 'index.html'), 'utf8');
    const ticketsData = fs.readFileSync(path.join(WORKSPACE, 'tickets.json'), 'utf8');
    const projectsData = fs.readFileSync(path.join(WORKSPACE, 'projects.json'), 'utf8');
    
    // Inject the current path for client-side routing
    const html = tmpl
      .replace('%%TICKETS_JSON%%', ticketsData)
      .replace('%%PROJECTS_JSON%%', projectsData)
      .replace('%%INITIAL_PATH%%', JSON.stringify(pathname));
    
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Error: ' + e.message);
  }
});

// WebSocket server on same HTTP server
const wss = new WebSocket.Server({ server });

// Broadcast to all connected clients
function broadcast(message) {
  const payload = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
  console.log(`📡 Broadcast: ${message.type} (${wss.clients.size} clients)`);
}

// Watch tickets.json for changes and broadcast updates
let lastTicketsData = fs.readFileSync(path.join(WORKSPACE, 'tickets.json'), 'utf8');
fs.watch(path.join(WORKSPACE, 'tickets.json'), (eventType) => {
  if (eventType === 'change') {
    try {
      const newData = fs.readFileSync(path.join(WORKSPACE, 'tickets.json'), 'utf8');
      if (newData !== lastTicketsData) {
        lastTicketsData = newData;
        const tickets = JSON.parse(newData);
        broadcast({
          type: 'tickets_update',
          tickets: tickets.tickets,
          activity: tickets.activity
        });
      }
    } catch (e) {
      console.error('Error reading tickets.json:', e.message);
    }
  }
});

wss.on('connection', (ws) => {
  console.log('🔌 New WebSocket connection');
  
  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message);
      console.log('📨 Received:', msg.type);
      
      // Echo back for now (can add commands later)
      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    } catch (e) {
      console.error('Invalid message:', e.message);
    }
  });
  
  ws.on('close', () => {
    console.log('❌ WebSocket disconnected');
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 Mission Control HTTP + WebSocket server running at http://127.0.0.1:${PORT}`);
  console.log(`📡 WebSocket upgrades handled on same port`);
});
