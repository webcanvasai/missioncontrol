const express = require('express');
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const cors = require('cors');
const chokidar = require('chokidar');
const WebSocket = require('ws');

const app = express();
const PORT = process.env.API_PORT || 3001;
const VAULT_PATH = '/home/chris/Kolenko/Mission Control/tickets';
const PROJECTS_FILE = path.join(__dirname, 'projects.json');

// Middleware
app.use(cors());
app.use(express.json());

// In-memory cache
let ticketsCache = [];
let projectsCache = [];

// Load projects
function loadProjects() {
  try {
    const data = fs.readFileSync(PROJECTS_FILE, 'utf8');
    projectsCache = JSON.parse(data).projects || [];
    console.log(`📦 Loaded ${projectsCache.length} projects`);
  } catch (e) {
    console.error('Error loading projects:', e.message);
    projectsCache = [];
  }
}

// Load tickets from Obsidian vault
function loadTickets() {
  try {
    const files = fs.readdirSync(VAULT_PATH);
    const tickets = [];
    
    files.forEach(file => {
      if (!file.endsWith('.md')) return;
      
      const filepath = path.join(VAULT_PATH, file);
      const content = fs.readFileSync(filepath, 'utf8');
      const parsed = matter(content);
      
      // Combine frontmatter and body
      const ticket = {
        ...parsed.data,
        description: parsed.content.trim()
      };
      
      tickets.push(ticket);
    });
    
    // Sort by createdAt desc
    tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    ticketsCache = tickets;
    console.log(`📝 Loaded ${tickets.length} tickets from Obsidian`);
    return tickets;
  } catch (e) {
    console.error('Error loading tickets:', e.message);
    return [];
  }
}

// Watch Obsidian vault for changes
const watcher = chokidar.watch(VAULT_PATH, {
  persistent: true,
  ignoreInitial: true
});

watcher.on('change', (filepath) => {
  console.log(`📝 Ticket changed: ${path.basename(filepath)}`);
  loadTickets();
  broadcastUpdate();
});

watcher.on('add', (filepath) => {
  console.log(`➕ Ticket added: ${path.basename(filepath)}`);
  loadTickets();
  broadcastUpdate();
});

watcher.on('unlink', (filepath) => {
  console.log(`🗑️ Ticket deleted: ${path.basename(filepath)}`);
  loadTickets();
  broadcastUpdate();
});

// WebSocket server for real-time updates
const wss = new WebSocket.Server({ port: 3002 });

function broadcastUpdate() {
  const payload = JSON.stringify({
    type: 'tickets_update',
    tickets: ticketsCache
  });
  
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
  
  console.log(`📡 Broadcast update to ${wss.clients.size} clients`);
}

wss.on('connection', (ws) => {
  console.log('🔌 WebSocket client connected');
  
  ws.on('close', () => {
    console.log('❌ WebSocket client disconnected');
  });
});

// API Endpoints

// GET /api/tickets - List all tickets
app.get('/api/tickets', (req, res) => {
  const { status, project, priority } = req.query;
  
  let filtered = ticketsCache;
  
  if (status) {
    filtered = filtered.filter(t => t.status === status);
  }
  
  if (project) {
    filtered = filtered.filter(t => t.project === project);
  }
  
  if (priority) {
    filtered = filtered.filter(t => t.priority === priority);
  }
  
  res.json({
    tickets: filtered,
    total: filtered.length
  });
});

// GET /api/tickets/:id - Get single ticket
app.get('/api/tickets/:id', (req, res) => {
  const ticket = ticketsCache.find(t => t.id === req.params.id);
  
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }
  
  res.json(ticket);
});

// POST /api/tickets - Create new ticket
app.post('/api/tickets', (req, res) => {
  try {
    const { title, description, status, priority, project } = req.body;
    
    // Generate ticket ID
    const existingIds = ticketsCache.map(t => parseInt(t.id.split('-')[1]));
    const nextId = Math.max(...existingIds, 0) + 1;
    const ticketId = `TICK-${String(nextId).padStart(3, '0')}`;
    
    const now = new Date().toISOString();
    
    const ticket = {
      id: ticketId,
      title,
      status: status || 'backlog',
      priority: priority || 'medium',
      project: project || 'Mission Control',
      createdAt: now,
      updatedAt: now
    };
    
    // Create frontmatter
    const frontmatter = {
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      project: ticket.project,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt
    };
    
    // Generate markdown
    const markdown = matter.stringify(description || '', frontmatter);
    
    // Write to Obsidian vault
    const filepath = path.join(VAULT_PATH, `${ticketId}.md`);
    fs.writeFileSync(filepath, markdown, 'utf8');
    
    console.log(`✅ Created ${ticketId}`);
    
    // Reload and broadcast
    loadTickets();
    broadcastUpdate();
    
    res.status(201).json(ticket);
  } catch (e) {
    console.error('Error creating ticket:', e);
    res.status(500).json({ error: e.message });
  }
});

// PUT /api/tickets/:id - Update ticket
app.put('/api/tickets/:id', (req, res) => {
  try {
    const { title, description, status, priority, project } = req.body;
    const ticketId = req.params.id;
    const filepath = path.join(VAULT_PATH, `${ticketId}.md`);
    
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    // Read existing ticket
    const content = fs.readFileSync(filepath, 'utf8');
    const parsed = matter(content);
    
    // Update fields
    const updated = {
      ...parsed.data,
      ...(title && { title }),
      ...(status && { status }),
      ...(priority && { priority }),
      ...(project && { project }),
      updatedAt: new Date().toISOString()
    };
    
    const newBody = description !== undefined ? description : parsed.content;
    
    // Write updated markdown
    const markdown = matter.stringify(newBody, updated);
    fs.writeFileSync(filepath, markdown, 'utf8');
    
    console.log(`✅ Updated ${ticketId}`);
    
    // Reload and broadcast
    loadTickets();
    broadcastUpdate();
    
    res.json(updated);
  } catch (e) {
    console.error('Error updating ticket:', e);
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/tickets/:id - Delete ticket
app.delete('/api/tickets/:id', (req, res) => {
  try {
    const ticketId = req.params.id;
    const filepath = path.join(VAULT_PATH, `${ticketId}.md`);
    
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    
    fs.unlinkSync(filepath);
    console.log(`🗑️ Deleted ${ticketId}`);
    
    // Reload and broadcast
    loadTickets();
    broadcastUpdate();
    
    res.json({ message: 'Ticket deleted' });
  } catch (e) {
    console.error('Error deleting ticket:', e);
    res.status(500).json({ error: e.message });
  }
});

// GET /api/projects - List projects
app.get('/api/projects', (req, res) => {
  res.json({
    projects: projectsCache,
    total: projectsCache.length
  });
});

// GET /api/stats - Get statistics
app.get('/api/stats', (req, res) => {
  const stats = {
    total: ticketsCache.length,
    byStatus: {},
    byPriority: {},
    byProject: {}
  };
  
  ticketsCache.forEach(t => {
    // By status
    stats.byStatus[t.status] = (stats.byStatus[t.status] || 0) + 1;
    
    // By priority
    stats.byPriority[t.priority] = (stats.byPriority[t.priority] || 0) + 1;
    
    // By project
    stats.byProject[t.project] = (stats.byProject[t.project] || 0) + 1;
  });
  
  res.json(stats);
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    tickets: ticketsCache.length,
    projects: projectsCache.length,
    timestamp: new Date().toISOString()
  });
});

// Initialize
loadProjects();
loadTickets();

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Mission Control API running on http://localhost:${PORT}`);
  console.log(`🔌 WebSocket server running on port 3002`);
  console.log(`📁 Watching Obsidian vault: ${VAULT_PATH}`);
});
