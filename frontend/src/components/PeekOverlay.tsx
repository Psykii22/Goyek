import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'

type Props = {
  fileData: ArrayBuffer | null
  page: number
  nightMode: boolean
  onClose: () => void
}

export default function PeekOverlay({ fileData, page, nightMode, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: Math.max(20, window.innerWidth - 296),
    y: Math.max(60, window.innerHeight - 390)
  }))
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return
      const dx = e.clientX - dragRef.current.startX
      const dy = e.clientY - dragRef.current.startY
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 268, dragRef.current.origX + dx)),
        y: Math.max(8, Math.min(window.innerHeight - 80, dragRef.current.origY + dy))
      })
    }
    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null
        setDragging(false)
      }
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  useEffect(() => {
    if (!fileData || !canvasRef.current) return
    let cancelled = false

    pdfjsLib.getDocument({ data: fileData.slice(0) }).promise.then(async (doc) => {
      if (cancelled || !canvasRef.current) return
      const targetPage = Math.max(1, Math.min(page, doc.numPages))
      const pg = await doc.getPage(targetPage)
      const baseVp = pg.getViewport({ scale: 1 })
      const scale = 240 / baseVp.width
      const vp = pg.getViewport({ scale })
      const dpr = window.devicePixelRatio || 1

      const canvas = canvasRef.current
      canvas.width = Math.floor(vp.width * dpr)
      canvas.height = Math.floor(vp.height * dpr)
      canvas.style.width = `${Math.floor(vp.width)}px`
      canvas.style.height = `${Math.floor(vp.height)}px`

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      await pg.render({
        canvasContext: ctx,
        viewport: vp,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
      } as any).promise
    }).catch(() => {})

    return () => { cancelled = true }
  }, [fileData, page])

  if (!fileData) return null

  return (
    <div
      className="peek-window"
      style={{ left: pos.x, top: pos.y }}
    >
      <div
        className={`peek-header ${dragging ? 'dragging' : ''}`}
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y }
          setDragging(true)
        }}
        title="Drag to move"
      >
        <span className="peek-title">Page {page}</span>
        <div className="peek-actions">
          <button className="peek-close" onClick={onClose} title="Close">×</button>
        </div>
      </div>
      <div className={`peek-body ${nightMode ? 'night-mode' : ''}`}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
