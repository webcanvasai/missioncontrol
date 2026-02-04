const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const WebSocket = require('ws');
const matter = require('gray-matter');

const WORKSPACE = '/home/chris/.openclaw/workspace';
const PORT = 18790;
const VAULT_PATH = '/home/chris/Kolenko/Mission Control/tickets';

// Valid routes - all others serve the same SPA
const VALID_ROUTES = ['/', '/tasks', '/projects', '/memory', '/captures', '/docs', '/people'];

// In-memory ticket cache
let ticketsCache = [];

// Load tickets from Obsidian vault
function loadTicketsFromObsidian() {
  try {
    const files = fs.readdirSync(VAULT_PATH);
    const tickets = [];
    
    files.forEach(file => {
      if (!file.endsWith('.md')) return;
      
      const filepath = path.join(VAULT_PATH, file);
      const content = fs.readFileSync(filepath, 'utf8');
      const parsed = matter(content);
      
      const ticket = {
        ...parsed.data,
        description: parsed.content.trim()
      };
      
      tickets.push(ticket);
    });
    
    tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    ticketsCache = tickets;
    return tickets;
  } catch (e) {
    console.error('Error loading tickets from Obsidian:', e.message);
    return [];
  }
}

// Parse request body for POST/PUT
function parseBody(req, callback) {
  let body = '';
  req.on('data', chunk => body += chunk.toString());
  req.on('end', () => {
    try {
      callback(null, JSON.parse(body));
    } catch (e) {
      callback(e);
    }
  });
}

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;
  
  // API Routes
  if (pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }
    
    // GET /api/tickets - List tickets
    if (pathname === '/api/tickets' && req.method === 'GET') {
      let filtered = ticketsCache;
      
      if (query.status) filtered = filtered.filter(t => t.status === query.status);
      if (query.project) filtered = filtered.filter(t => t.project === query.project);
      if (query.priority) filtered = filtered.filter(t => t.priority === query.priority);
      
      res.writeHead(200);
      res.end(JSON.stringify({ tickets: filtered, total: filtered.length }));
      return;
    }
    
    // GET /api/tickets/:id - Get single ticket
    if (pathname.match(/^\/api\/tickets\/TICK-\d+$/) && req.method === 'GET') {
      const id = pathname.split('/').pop();
      const ticket = ticketsCache.find(t => t.id === id);
      
      if (!ticket) {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Ticket not found' }));
        return;
      }
      
      res.writeHead(200);
      res.end(JSON.stringify(ticket));
      return;
    }
    
    // GET /api/stats - Get statistics
    if (pathname === '/api/stats' && req.method === 'GET') {
      const stats = {
        total: ticketsCache.length,
        byStatus: {},
        byPriority: {},
        byProject: {}
      };
      
      ticketsCache.forEach(t => {
        stats.byStatus[t.status] = (stats.byStatus[t.status] || 0) + 1;
        stats.byPriority[t.priority] = (stats.byPriority[t.priority] || 0) + 1;
        stats.byProject[t.project] = (stats.byProject[t.project] || 0) + 1;
      });
      
      res.writeHead(200);
      res.end(JSON.stringify(stats));
      return;
    }
    
    // GET /api/health - Health check
    if (pathname === '/api/health' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({
        status: 'ok',
        tickets: ticketsCache.length,
        timestamp: new Date().toISOString()
      }));
      return;
    }
    
    // API route not found
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'API endpoint not found' }));
    return;
  }
  
  // Web UI Routes - serve React build
  const DIST_PATH = path.join(WORKSPACE, 'missioncontrol', 'web', 'dist');
  
  // Serve static assets from dist
  if (pathname.startsWith('/assets/')) {
    const assetPath = path.join(DIST_PATH, pathname);
    if (fs.existsSync(assetPath)) {
      const ext = path.extname(assetPath);
      const contentTypes = {
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
      };
      const contentType = contentTypes[ext] || 'application/octet-stream';
      
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(fs.readFileSync(assetPath));
      return;
    }
  }
  
  // Serve index.html for all other routes (SPA)
  try {
    const indexPath = path.join(DIST_PATH, 'index.html');
    const html = fs.readFileSync(indexPath, 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Error serving React app: ' + e.message);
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

// Watch both tickets.json and Obsidian vault for changes
let lastTicketsData = fs.readFileSync(path.join(WORKSPACE, 'tickets.json'), 'utf8');

// Watch tickets.json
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

// Watch Obsidian vault
fs.watch(VAULT_PATH, (eventType, filename) => {
  if (filename && filename.endsWith('.md')) {
    console.log(`📝 Obsidian file changed: ${filename}`);
    loadTicketsFromObsidian();
    broadcast({
      type: 'tickets_update',
      tickets: ticketsCache,
      activity: []
    });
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

// Initialize
console.log('Loading tickets from Obsidian...');
loadTicketsFromObsidian();
console.log(`📝 Loaded ${ticketsCache.length} tickets from Obsidian`);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 Mission Control HTTP + WebSocket server running at http://127.0.0.1:${PORT}`);
  console.log(`📡 WebSocket upgrades handled on same port`);
  console.log(`🔌 API available at /api/tickets, /api/stats, /api/health`);
  console.log(`📁 Watching Obsidian vault: ${VAULT_PATH}`);
});
