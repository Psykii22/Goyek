import { useState, useEffect, useRef } from 'react'

export default function CommandPalette({
  isOpen,
  onClose,
  commands
}: {
  isOpen: boolean
  onClose: () => void
  commands: { id: string; label: string; shortcut?: string; action: () => void }[]
}) {
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setSearch('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  if (!isOpen) return null

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(search.toLowerCase()) || 
    c.id.toLowerCase().includes(search.toLowerCase())
  )

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
      e.preventDefault()
    } else if (e.key === 'ArrowDown') {
      setSelectedIndex((s) => (s + 1) % filtered.length)
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      setSelectedIndex((s) => (s - 1 + filtered.length) % filtered.length)
      e.preventDefault()
    } else if (e.key === 'Enter') {
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action()
        onClose()
      }
      e.preventDefault()
    }
  }

  return (
    <div
      className="cmd-overlay"
      onClick={onClose}
    >
      <div className="cmd-box" onClick={(e) => e.stopPropagation()}>
      <input
        ref={inputRef}
        value={search}
        placeholder="Type a command…  (open, split, night, pin, :q)"
        onChange={(e) => {
          setSearch(e.target.value)
          setSelectedIndex(0)
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="cmd-list">
        {filtered.map((cmd, i) => (
          <div
            key={cmd.id}
            onClick={() => {
              cmd.action()
              onClose()
            }}
            className={'cmd-item' + (i === selectedIndex ? ' active' : '')}
            onMouseEnter={() => setSelectedIndex(i)}
          >
            <span>{cmd.label} <span style={{ opacity: 0.5 }}>· {cmd.id}</span></span>
            <span className="sc">{cmd.shortcut || ''}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="cmd-item"><span>No matches</span><span className="sc">esc</span></div>
        )}
      </div>
      </div>
    </div>
  )
}
