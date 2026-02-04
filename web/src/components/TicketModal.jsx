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

function renderMarkdown(text) {
  if (!text) return 'No description provided.'
  const rawHtml = marked.parse(text)
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'input'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'type', 'checked', 'disabled']
  })
}

export default function TicketModal({ ticket, onClose }) {
  // Close on Escape key
  useEffect(() => {
    function handleEscape(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])
  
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
          
          <div className="modal-section">
            <div className="modal-section-title">Details</div>
            <div className="modal-tags">
              <span className="modal-tag status">{ticket.status || 'backlog'}</span>
              <span className={`modal-tag priority-${ticket.priority || 'medium'}`}>
                {ticket.priority || 'medium'} priority
              </span>
              <span className="modal-tag project">{ticket.project || 'general'}</span>
            </div>
          </div>
          
          <div className="modal-section">
            <div className="modal-section-title">Metadata</div>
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
            </div>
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
