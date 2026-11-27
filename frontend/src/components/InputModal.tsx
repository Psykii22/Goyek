import { useEffect, useRef, useState } from 'react'

type Props = {
  isOpen: boolean
  title: string
  placeholder: string
  submitLabel?: string
  onClose: () => void
  onSubmit: (value: string) => void
}

export default function InputModal({
  isOpen,
  title,
  placeholder,
  submitLabel = 'Confirm',
  onClose,
  onSubmit
}: Props) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setValue('')
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!value.trim()) return
    onSubmit(value.trim())
    onClose()
  }

  return (
    <div className="cmd-overlay" onClick={onClose}>
      <form className="input-modal-box" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="input-modal-title">{title}</div>
        <input
          ref={inputRef}
          className="input-modal-field"
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            }
          }}
        />
        <div className="input-modal-actions">
          <button type="button" className="craft-subtle-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="input-modal-submit" disabled={!value.trim()}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
