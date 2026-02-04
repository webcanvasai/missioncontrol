import { useState, useEffect } from 'react'
import './App.css'
import KanbanBoard from './components/KanbanBoard'
import TopNav from './components/TopNav'
import KeyboardShortcutsHelp from './components/KeyboardShortcutsHelp'
import CommandPalette from './components/CommandPalette'
import { useKeyboardShortcuts, useSequenceShortcuts } from './hooks/useKeyboardShortcuts'

function App() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState(null)

  // Fetch tickets from API
  useEffect(() => {
    fetchTickets()
  }, [])

  // WebSocket connection for real-time updates
  useEffect(() => {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${wsProtocol}//${window.location.host}`)
    
    ws.onopen = () => {
      console.log('🔌 Connected to WebSocket')
      setConnected(true)
    }
    
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.type === 'tickets_update') {
        console.log('📨 Real-time update received')
        setTickets(msg.tickets)
      }
    }
    
    ws.onclose = () => {
      console.log('❌ WebSocket disconnected')
      setConnected(false)
    }
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }
    
    return () => ws.close()
  }, [])

  async function fetchTickets() {
    try {
      const res = await fetch('/api/tickets')
      const data = await res.json()
      setTickets(data.tickets)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching tickets:', error)
      setLoading(false)
    }
  }
  
  // Keyboard shortcuts
  useKeyboardShortcuts({
    onCommandPalette: () => {
      setShowCommandPalette(true)
    },
    onEscape: () => {
      setShowHelp(false)
      setShowCommandPalette(false)
      setSelectedTicket(null)
    },
    onNewTask: () => {
      console.log('New task (coming soon)')
      // TODO: Implement create task modal
    },
    onFocusSearch: () => {
      console.log('Focus search (coming soon)')
      // TODO: Implement search
    },
    onShowHelp: () => {
      setShowHelp(true)
    },
    onJumpToColumn: (index) => {
      const columns = ['backlog', 'groomed', 'todo', 'in-progress', 'done']
      const columnId = `col-${columns[index]}`
      const element = document.getElementById(columnId)
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  })
  
  useSequenceShortcuts({
    onGoToTasks: () => {
      console.log('Navigate to Tasks (already on Tasks)')
      // Already on tasks view
    },
    onGoToProjects: () => {
      console.log('Navigate to Projects (coming soon)')
      // TODO: Implement views
    },
    onGoToMemory: () => {
      console.log('Navigate to Memory (coming soon)')
      // TODO: Implement views
    },
    onGoToDocs: () => {
      console.log('Navigate to Docs (coming soon)')
      // TODO: Implement views
    }
  })

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner">🚀</div>
        <div>Loading Mission Control...</div>
      </div>
    )
  }

  return (
    <div className="app">
      <TopNav connected={connected} onShowHelp={() => setShowHelp(true)} />
      <KanbanBoard 
        tickets={tickets} 
        onRefresh={fetchTickets}
        selectedTicketId={selectedTicket}
        onCloseTicket={() => setSelectedTicket(null)}
      />
      {showCommandPalette && (
        <CommandPalette 
          tickets={tickets}
          onClose={() => setShowCommandPalette(false)}
          onSelectTicket={(id) => setSelectedTicket(id)}
        />
      )}
      {showHelp && <KeyboardShortcutsHelp onClose={() => setShowHelp(false)} />}
    </div>
  )
}

export default App
