import { useState, useEffect } from 'react'
import './App.css'
import KanbanBoard from './components/KanbanBoard'
import TopNav from './components/TopNav'

function App() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)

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
      <TopNav connected={connected} />
      <KanbanBoard tickets={tickets} onRefresh={fetchTickets} />
    </div>
  )
}

export default App
