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

export default function TicketCard({ ticket, onClick }) {
  const priorityClass = ticket.priority || 'medium'
  
  return (
    <div className="card" onClick={onClick}>
      <div className="card-title">
        <span className={`card-priority ${priorityClass}`}></span>
        <span>{ticket.title}</span>
      </div>
      <div className="card-meta">
        <span className="card-id">{ticket.id}</span>
        <span className="card-project">{ticket.project}</span>
      </div>
      <div className="card-footer">
        <span className="card-time">{timeAgo(ticket.updatedAt)}</span>
      </div>
    </div>
  )
}
