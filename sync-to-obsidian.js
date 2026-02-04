#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');

const VAULT_PATH = '/home/chris/Kolenko/Mission Control/tickets';
const TICKETS_JSON = path.join(__dirname, 'tickets.json');

function syncTicketsToObsidian() {
  console.log('📝 Syncing tickets to Obsidian...');
  
  // Read tickets.json
  const data = JSON.parse(fs.readFileSync(TICKETS_JSON, 'utf8'));
  const tickets = data.tickets || [];
  
  console.log(`Found ${tickets.length} tickets to sync`);
  
  tickets.forEach(ticket => {
    const filename = `${ticket.id}.md`;
    const filepath = path.join(VAULT_PATH, filename);
    
    // Extract frontmatter
    const frontmatter = {
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      project: ticket.project,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt
    };
    
    // Body is the description
    const body = ticket.description || '';
    
    // Generate markdown with frontmatter
    const markdown = matter.stringify(body, frontmatter);
    
    // Write to Obsidian vault
    fs.writeFileSync(filepath, markdown, 'utf8');
    console.log(`✅ Synced ${ticket.id}`);
  });
  
  console.log(`🎉 Sync complete! ${tickets.length} tickets written to ${VAULT_PATH}`);
}

// Run sync
syncTicketsToObsidian();
