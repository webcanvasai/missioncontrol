import { useEffect } from 'react'

export default function KeyboardShortcutsHelp({ onClose }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])
  
  const shortcuts = [
    {
      category: 'Navigation',
      items: [
        { keys: ['G', 'then', 'T'], description: 'Go to Tasks' },
        { keys: ['G', 'then', 'P'], description: 'Go to Projects' },
        { keys: ['G', 'then', 'M'], description: 'Go to Memory' },
        { keys: ['G', 'then', 'D'], description: 'Go to Docs' },
        { keys: ['1', '2', '3', '4', '5'], description: 'Jump to swim lane column' },
      ]
    },
    {
      category: 'Actions',
      items: [
        { keys: ['Cmd', 'K'], description: 'Open command palette', mac: 'Cmd+K', win: 'Ctrl+K' },
        { keys: ['N'], description: 'New task' },
        { keys: ['/'], description: 'Focus search' },
        { keys: ['Esc'], description: 'Close modal/panel' },
        { keys: ['?'], description: 'Show this help' },
      ]
    }
  ]
  
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
  
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-section">
            <div className="modal-title">
              <span>⌨️</span>
              <span>Keyboard Shortcuts</span>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="shortcuts-body">
          {shortcuts.map(section => (
            <div key={section.category} className="shortcuts-section">
              <div className="shortcuts-category">{section.category}</div>
              <div className="shortcuts-list">
                {section.items.map((item, i) => (
                  <div key={i} className="shortcut-item">
                    <div className="shortcut-keys">
                      {item.mac && item.win ? (
                        <kbd className="kbd">{isMac ? item.mac : item.win}</kbd>
                      ) : (
                        item.keys.map((key, j) => (
                          <span key={j}>
                            {key === 'then' ? (
                              <span className="shortcut-then">then</span>
                            ) : (
                              <kbd className="kbd">{key}</kbd>
                            )}
                          </span>
                        ))
                      )}
                    </div>
                    <div className="shortcut-description">{item.description}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          
          <div className="shortcuts-footer">
            Press <kbd className="kbd">?</kbd> anytime to show this help
          </div>
        </div>
      </div>
    </div>
  )
}
