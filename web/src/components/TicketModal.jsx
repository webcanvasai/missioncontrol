import { useEffect } from 'react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

// Configure marked
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false
})

function extractWikilinks(text) {
  if (!text) return []
  const wikilinkRegex = /\[\[([^\]]+)\]\]/g
  const matches = []
  let match
  while ((match = wikilinkRegex.exec(text)) !== null) {
    matches.push(match[1])
  }
  return matches
}

function renderMarkdown(text) {
  if (!text) return 'No description provided.'
  
  // Replace [[wikilinks]] with HTML links before parsing markdown
  let processed = text.replace(/\[\[([^\]]+)\]\]/g, (match, linkText) => {
    // Check if it's a ticket reference (TICK-XXX)
    if (linkText.match(/^TICK-\d+$/)) {
      return `<a href="#" class="wikilink wikilink-ticket" data-ticket="${linkText}">${linkText}</a>`
    }
    // Otherwise it's an Obsidian note
    return `<a href="#" class="wikilink wikilink-note" data-note="${linkText}">${linkText}</a>`
  })
  
  const rawHtml = marked.parse(processed)
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'input'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'type', 'checked', 'disabled', 'class', 'data-ticket', 'data-note']
  })
}

export default function TicketModal({ ticket, onClose, allTickets = [] }) {
  // Close on Escape key
  useEffect(() => {
    function handleEscape(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])
  
  // Check blocker status
  const blockedBy = ticket.dependencies && ticket.dependencies.length > 0
    ? ticket.dependencies
        .map(depId => allTickets.find(t => t.id === depId))
        .filter(Boolean)
    : []
  
  const unresolvedBlockers = blockedBy.filter(t => t.status !== 'done')
  const isBlocked = unresolvedBlockers.length > 0
  
  // Extract wikilinks from description
  const wikilinks = extractWikilinks(ticket.description)
  const linkedTickets = wikilinks.filter(link => link.match(/^TICK-\d+$/))
  const linkedNotes = wikilinks.filter(link => !link.match(/^TICK-\d+$/))
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-section">
            <div className="modal-id">{ticket.id}</div>
            <div className="modal-title">
              <span className={`card-priority ${ticket.priority || 'medium'}`}></span>
              <span>{ticket.title}</span>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="modal-body">
          <div className="modal-section">
            <div className="modal-section-title">Description</div>
            <div 
              className="modal-description"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(ticket.description) }}
            />
          </div>
          
          {isBlocked && (
            <div className="modal-section modal-section-blocked">
              <div className="modal-section-title">🔒 Blocked By</div>
              <div className="modal-blocker-warning">
                This task is blocked by {unresolvedBlockers.length} unresolved {unresolvedBlockers.length === 1 ? 'dependency' : 'dependencies'}
              </div>
              <div className="modal-blockers">
                {unresolvedBlockers.map(blocker => (
                  <div key={blocker.id} className="modal-blocker-item">
                    <span className="modal-blocker-id">{blocker.id}</span>
                    <span className="modal-blocker-title">{blocker.title}</span>
                    <span className={`modal-blocker-status status-${blocker.status}`}>
                      {blocker.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {ticket.context && (
            <div className="modal-section">
              <div className="modal-section-title">🎯 Context & Purpose</div>
              <div className="modal-description">
                {ticket.context}
              </div>
            </div>
          )}
          
          {ticket.acceptanceCriteria && ticket.acceptanceCriteria.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">✅ Acceptance Criteria</div>
              <ul className="modal-list">
                {ticket.acceptanceCriteria.map((criterion, i) => (
                  <li key={i}>{criterion}</li>
                ))}
              </ul>
            </div>
          )}
          
          {ticket.dependencies && ticket.dependencies.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">🔗 Dependencies</div>
              <div className="modal-tags">
                {ticket.dependencies.map((dep) => (
                  <span key={dep} className="modal-tag dependency">{dep}</span>
                ))}
              </div>
            </div>
          )}
          
          {ticket.relatedDocs && ticket.relatedDocs.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">📄 Related Docs</div>
              <div className="modal-tags">
                {ticket.relatedDocs.map((doc) => (
                  <span key={doc} className="modal-tag doc">{doc}</span>
                ))}
              </div>
            </div>
          )}
          
          {linkedNotes.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">🔗 Linked Notes</div>
              <div className="modal-description">
                Found {linkedNotes.length} wikilink{linkedNotes.length !== 1 ? 's' : ''} to Obsidian notes in description:
              </div>
              <div className="modal-tags">
                {linkedNotes.map((note) => (
                  <span key={note} className="modal-tag wikilink-tag">{note}</span>
                ))}
              </div>
            </div>
          )}
          
          {linkedTickets.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-title">🎫 Linked Tickets</div>
              <div className="modal-tags">
                {linkedTickets.map((ticketId) => (
                  <span key={ticketId} className="modal-tag dependency">{ticketId}</span>
                ))}
              </div>
            </div>
          )}
          
          <div className="modal-section">
            <div className="modal-section-title">Details</div>
            <div className="modal-meta">
              <div className="modal-meta-item">
                <div className="modal-meta-label">Project</div>
                <div className="modal-meta-value">{ticket.project || 'General'}</div>
              </div>
              <div className="modal-meta-item">
                <div className="modal-meta-label">Priority</div>
                <div className="modal-meta-value">{ticket.priority || 'medium'}</div>
              </div>
              <div className="modal-meta-item">
                <div className="modal-meta-label">Status</div>
                <div className="modal-meta-value">{ticket.status || 'backlog'}</div>
              </div>
              {ticket.estimatedEffort && (
                <div className="modal-meta-item">
                  <div className="modal-meta-label">Effort</div>
                  <div className="modal-meta-value">{ticket.estimatedEffort}</div>
                </div>
              )}
            </div>
            {ticket.tags && ticket.tags.length > 0 && (
              <div className="modal-tags" style={{marginTop: '12px'}}>
                {ticket.tags.map((tag) => (
                  <span key={tag} className="modal-tag tag">{tag}</span>
                ))}
              </div>
            )}
          </div>
          
          <div className="modal-section">
            <div className="modal-dates">
              <div>Created: {new Date(ticket.createdAt).toLocaleString()}</div>
              <div>Updated: {new Date(ticket.updatedAt).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
