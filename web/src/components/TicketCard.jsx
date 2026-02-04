function timeAgo(dateStr) {
  const now = new Date()
  const d = new Date(dateStr)
  const diffMs = now - d
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return mins + 'm ago'
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return hrs + 'h ago'
  const days = Math.floor(hrs / 24)
  if (days < 7) return days + 'd ago'
  return Math.floor(days / 7) + 'w ago'
}

export default function TicketCard({ ticket, onClick, allTickets = [] }) {
  const priorityClass = ticket.priority || 'medium'
  
  // Check if ticket is blocked by unresolved dependencies
  const isBlocked = ticket.dependencies && ticket.dependencies.length > 0 && 
    ticket.dependencies.some(depId => {
      const dep = allTickets.find(t => t.id === depId)
      return dep && dep.status !== 'done'
    })
  
  return (
    <div className={`card ${isBlocked ? 'card-blocked' : ''}`} onClick={onClick}>
      <div className="card-title">
        <span className={`card-priority ${priorityClass}`}></span>
        <span>{ticket.title}</span>
        {isBlocked && <span className="card-blocked-badge" title="Blocked by dependencies">🔒</span>}
      </div>
      <div className="card-meta">
        <span className="card-id">{ticket.id}</span>
        <span className="card-project">{ticket.project}</span>
        {ticket.tags && ticket.tags.length > 0 && (
          <span className="card-tags" title={ticket.tags.join(', ')}>
            🏷️ {ticket.tags.length}
          </span>
        )}
      </div>
      <div className="card-footer">
        <span className="card-time">{timeAgo(ticket.updatedAt)}</span>
      </div>
    </div>
  )
}
