export default function TopNav({ connected }) {
  return (
    <div className="topnav">
      <div className="topnav-item active">
        <span>🚀</span>
        <span>Mission Control</span>
      </div>
      <div className="topnav-item">
        <span>📋</span>
        <span>Tasks</span>
      </div>
      <div className="topnav-item">
        <span>📊</span>
        <span>Projects</span>
      </div>
      <div className="topnav-item">
        <span>🧠</span>
        <span>Memory</span>
      </div>
      
      <div className="topnav-right">
        <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
          {connected ? '🟢 Live' : '🔴 Offline'}
        </div>
        <div className="topnav-user">Chris</div>
      </div>
    </div>
  )
}
