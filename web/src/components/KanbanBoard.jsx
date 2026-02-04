import { useState, useMemo, useEffect } from 'react'
import TicketCard from './TicketCard'
import TicketModal from './TicketModal'

export default function KanbanBoard({ tickets, onRefresh, selectedTicketId, onCloseTicket }) {
  const [selectedTicket, setSelectedTicket] = useState(null)
  
  // Open ticket when selected from command palette
  useEffect(() => {
    if (selectedTicketId) {
      const ticket = tickets.find(t => t.id === selectedTicketId)
      if (ticket) {
        setSelectedTicket(ticket)
      }
    }
  }, [selectedTicketId, tickets])
  
  // Group tickets by status
  const groups = useMemo(() => {
    const grouped = {
      'backlog': [],
      'groomed': [],
      'todo': [],
      'in-progress': [],
      'done': []
    }
    
    tickets.forEach(ticket => {
      const status = ticket.status || 'backlog'
      if (grouped[status]) {
        grouped[status].push(ticket)
      }
    })
    
    // Sort each group by createdAt desc (newest first)
    Object.keys(grouped).forEach(status => {
      grouped[status].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    })
    
    return grouped
  }, [tickets])
  
  // Calculate stats
  const stats = useMemo(() => {
    const total = tickets.length
    const notStarted = groups.backlog.length + groups.groomed.length
    const active = groups.todo.length + groups['in-progress'].length
    const done = groups.done.length
    const completion = total > 0 ? Math.round((done / total) * 100) : 0
    
    return { total, notStarted, active, done, completion }
  }, [tickets, groups])
  
  const columns = [
    { key: 'backlog', title: 'Backlog', icon: '📦' },
    { key: 'groomed', title: 'Groomed', icon: '✍️' },
    { key: 'todo', title: 'Todo', icon: '📋' },
    { key: 'in-progress', title: 'In Progress', icon: '⚡' },
    { key: 'done', title: 'Done', icon: '✅' }
  ]
  
  return (
    <>
      <div className="header">
        <div className="stats-row">
          <div className="stat-box">
            <div className="stat-value todo">{stats.notStarted}</div>
            <div className="stat-label">Not Started</div>
          </div>
          <div className="stat-box">
            <div className="stat-value active">{stats.active}</div>
            <div className="stat-label">Active</div>
          </div>
          <div className="stat-box">
            <div className="stat-value total">{stats.total}</div>
            <div className="stat-label">Total</div>
          </div>
          <div className="stat-box">
            <div className="stat-value completion">{stats.completion}%</div>
            <div className="stat-label">Completion</div>
          </div>
        </div>
        
        <div className="toolbar">
          <button className="btn primary">
            <span>+</span>
            <span>New task</span>
          </button>
          <div className="filter-tag active">All projects</div>
        </div>
      </div>
      
      <div className="board">
        {columns.map(col => (
          <div key={col.key} className="board-column">
            <div className="column-header">
              <div className="column-title">
                <span className="column-icon">{col.icon}</span>
                <span>{col.title}</span>
              </div>
              <div className="column-count" id={`count-${col.key}`}>
                {groups[col.key].length}
              </div>
            </div>
            
            <div className="column-content" id={`col-${col.key}`}>
              {groups[col.key].length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">📭</div>
                  <div className="empty-text">No tasks</div>
                </div>
              ) : (
                groups[col.key].map(ticket => (
                  <TicketCard 
                    key={ticket.id} 
                    ticket={ticket}
                    allTickets={tickets}
                    onClick={() => setSelectedTicket(ticket)}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>
      
      {selectedTicket && (
        <TicketModal 
          ticket={selectedTicket}
          allTickets={tickets}
          onClose={() => {
            setSelectedTicket(null)
            onCloseTicket?.()
          }}
        />
      )}
    </>
  )
}
