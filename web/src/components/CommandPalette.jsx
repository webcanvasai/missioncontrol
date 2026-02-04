import { useState, useEffect, useRef } from 'react'

export default function CommandPalette({ tickets = [], onClose, onSelectTicket }) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  
  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])
  
  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(i => Math.min(i + 1, filteredResults.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(i => Math.max(i - 1, 0))
      } else if (e.key === 'Enter' && filteredResults.length > 0) {
        e.preventDefault()
        handleSelect(filteredResults[selectedIndex])
      }
    }
    
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  })
  
  // Filter results
  const filteredResults = []
  
  // Add quick actions
  const actions = [
    { type: 'action', id: 'new-task', title: 'New Task', icon: '➕', description: 'Create a new ticket' },
    { type: 'action', id: 'filter-done', title: 'Filter: Done', icon: '✅', description: 'Show only done tickets' },
    { type: 'action', id: 'filter-high', title: 'Filter: High Priority', icon: '🔴', description: 'Show high priority tickets' },
  ]
  
  if (query.length === 0) {
    // Show actions when no query
    filteredResults.push(...actions)
    
    // Show recent tickets
    const recentTickets = tickets
      .slice(0, 5)
      .map(t => ({ type: 'ticket', ...t }))
    filteredResults.push(...recentTickets)
  } else {
    // Search tickets
    const lowerQuery = query.toLowerCase()
    
    // Fuzzy search: ID, title, description, project
    const matchedTickets = tickets
      .filter(t => {
        const searchText = `${t.id} ${t.title} ${t.description || ''} ${t.project || ''}`.toLowerCase()
        return searchText.includes(lowerQuery)
      })
      .map(t => ({ type: 'ticket', ...t }))
      .slice(0, 10)
    
    // Also search actions
    const matchedActions = actions.filter(a => 
      a.title.toLowerCase().includes(lowerQuery) ||
      a.description.toLowerCase().includes(lowerQuery)
    )
    
    filteredResults.push(...matchedActions, ...matchedTickets)
  }
  
  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])
  
  const handleSelect = (item) => {
    if (item.type === 'ticket') {
      onSelectTicket?.(item.id)
      onClose()
    } else if (item.type === 'action') {
      console.log('Action:', item.id)
      // TODO: Implement actions
      onClose()
    }
  }
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        <div className="command-search">
          <span className="command-search-icon">🔍</span>
          <input
            ref={inputRef}
            type="text"
            className="command-input"
            placeholder="Search tickets, actions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="kbd command-hint">Esc</kbd>
        </div>
        
        <div className="command-results">
          {filteredResults.length === 0 ? (
            <div className="command-empty">
              <div className="empty-icon">🔍</div>
              <div className="empty-text">No results found</div>
            </div>
          ) : (
            filteredResults.map((item, i) => (
              <div
                key={item.type === 'ticket' ? item.id : item.id}
                className={`command-item ${i === selectedIndex ? 'selected' : ''}`}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(i)}
              >
                {item.type === 'ticket' ? (
                  <>
                    <div className="command-item-icon">
                      <span className={`card-priority ${item.priority || 'medium'}`}></span>
                    </div>
                    <div className="command-item-content">
                      <div className="command-item-title">
                        <span className="command-item-id">{item.id}</span>
                        <span>{item.title}</span>
                      </div>
                      <div className="command-item-meta">
                        <span>{item.project}</span>
                        <span>•</span>
                        <span>{item.status}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="command-item-icon">
                      <span>{item.icon}</span>
                    </div>
                    <div className="command-item-content">
                      <div className="command-item-title">{item.title}</div>
                      <div className="command-item-meta">{item.description}</div>
                    </div>
                  </>
                )}
                <div className="command-item-shortcut">
                  <kbd className="kbd">↵</kbd>
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="command-footer">
          <div className="command-footer-hint">
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd>
            <span>Navigate</span>
          </div>
          <div className="command-footer-hint">
            <kbd className="kbd">↵</kbd>
            <span>Select</span>
          </div>
          <div className="command-footer-hint">
            <kbd className="kbd">Esc</kbd>
            <span>Close</span>
          </div>
        </div>
      </div>
    </div>
  )
}
