import { useEffect, useCallback } from 'react'

/**
 * Global keyboard shortcuts hook for Mission Control
 * Ignores shortcuts when user is typing in input/textarea
 */
export function useKeyboardShortcuts(handlers = {}) {
  const handleKeyDown = useCallback((event) => {
    // Ignore if typing in input/textarea
    const target = event.target
    const isTyping = target.tagName === 'INPUT' || 
                    target.tagName === 'TEXTAREA' || 
                    target.isContentEditable
    
    const key = event.key
    const cmdOrCtrl = event.metaKey || event.ctrlKey
    const shift = event.shiftKey
    
    // Cmd/Ctrl+K - Command palette
    if (cmdOrCtrl && key === 'k') {
      event.preventDefault()
      handlers.onCommandPalette?.()
      return
    }
    
    // Escape - Close modals/panels
    if (key === 'Escape') {
      event.preventDefault()
      handlers.onEscape?.()
      return
    }
    
    // Don't process other shortcuts when typing
    if (isTyping) return
    
    // N - New task
    if (key === 'n' || key === 'N') {
      event.preventDefault()
      handlers.onNewTask?.()
      return
    }
    
    // / - Focus search
    if (key === '/') {
      event.preventDefault()
      handlers.onFocusSearch?.()
      return
    }
    
    // ? - Show help
    if (shift && key === '?') {
      event.preventDefault()
      handlers.onShowHelp?.()
      return
    }
    
    // 1-5 - Jump to swim lanes
    if (['1', '2', '3', '4', '5'].includes(key)) {
      event.preventDefault()
      const columnIndex = parseInt(key) - 1
      handlers.onJumpToColumn?.(columnIndex)
      return
    }
    
    // G sequences (two-key shortcuts)
    // This is handled separately via a state machine in the component
    
  }, [handlers])
  
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

/**
 * Hook for two-key shortcuts like "g then p"
 */
export function useSequenceShortcuts(handlers = {}) {
  useEffect(() => {
    let lastKey = null
    let sequenceTimeout = null
    
    const handleKeyDown = (event) => {
      const target = event.target
      const isTyping = target.tagName === 'INPUT' || 
                      target.tagName === 'TEXTAREA' || 
                      target.isContentEditable
      
      if (isTyping) {
        lastKey = null
        return
      }
      
      const key = event.key.toLowerCase()
      
      // Start sequence with 'g'
      if (key === 'g' && lastKey !== 'g') {
        lastKey = 'g'
        
        // Reset after 1 second
        clearTimeout(sequenceTimeout)
        sequenceTimeout = setTimeout(() => {
          lastKey = null
        }, 1000)
        
        return
      }
      
      // Complete sequences
      if (lastKey === 'g') {
        event.preventDefault()
        clearTimeout(sequenceTimeout)
        
        if (key === 'p') {
          handlers.onGoToProjects?.()
        } else if (key === 't') {
          handlers.onGoToTasks?.()
        } else if (key === 'm') {
          handlers.onGoToMemory?.()
        } else if (key === 'd') {
          handlers.onGoToDocs?.()
        }
        
        lastKey = null
      }
    }
    
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      clearTimeout(sequenceTimeout)
    }
  }, [handlers])
}
