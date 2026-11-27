import { useEffect, useState } from 'react'
import PdfCanvas from './viewer/PdfCanvas'
import CommandPalette from './components/CommandPalette'
import InputModal from './components/InputModal'
import PeekOverlay from './components/PeekOverlay'
import WorkspaceSidebar from './components/WorkspaceSidebar'
import WorkspaceDashboard, { SplitSession } from './components/WorkspaceDashboard'

function wails<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    const r = fn()
    return (r as Promise<T>).catch(() => fallback)
  } catch {
    return Promise.resolve(fallback)
  }
}

declare global {
  interface Window {
    go?: any
    runtime?: any
  }
}

type BufferInfo = {
  id: string
  path: string
  data: ArrayBuffer
}

type PaneState = {
  id: string
  bufferId: string | null
  page: number
  zoom: number
}

export default function App() {
  const [buffers, setBuffers] = useState<BufferInfo[]>([])
  const [panes, setPanes] = useState<PaneState[]>([{ id: 'pane-1', bufferId: null, page: 1, zoom: 1.4 }])
  const [activePaneIndex, setActivePaneIndex] = useState(0)

  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [status, setStatus] = useState('goyek ready')
  const [recents, setRecents] = useState<any[]>([])
  const [texLine, setTexLine] = useState(1)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [paletteMode, setPaletteMode] = useState<'commands' | 'buffers'>('commands')
  const [showResearch, setShowResearch] = useState(false)
  const [lastSel, setLastSel] = useState<{ text: string; page: number } | null>(null)
  const [showSidebar, setShowSidebar] = useState(true)
  const [viewMode, setViewMode] = useState<'dashboard' | 'reader'>('dashboard')
  const [activeCategory, setActiveCategory] = useState('library')
  const [rawFolders, setRawFolders] = useState<{ id: string; name: string }[]>(() => {
    try {
      const saved = localStorage.getItem('goyek_folders_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return [
      { id: 'documents', name: 'Documents' },
      { id: 'papers', name: 'Research Papers' },
      { id: 'textbooks', name: 'Textbooks' }
    ]
  })
  const [docFolders, setDocFolders] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('goyek_doc_folders_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return {}
  })

  useEffect(() => {
    try { localStorage.setItem('goyek_folders_v1', JSON.stringify(rawFolders)) } catch {}
  }, [rawFolders])

  useEffect(() => {
    try { localStorage.setItem('goyek_doc_folders_v1', JSON.stringify(docFolders)) } catch {}
  }, [docFolders])

  const [hiddenDocs, setHiddenDocs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('goyek_hidden_docs_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return []
  })

  useEffect(() => {
    try { localStorage.setItem('goyek_hidden_docs_v1', JSON.stringify(hiddenDocs)) } catch {}
  }, [hiddenDocs])

  const visibleRecents = recents.filter(r => !hiddenDocs.includes(r.path))

  const [nightMode, setNightMode] = useState<boolean>(() => {
    try { return localStorage.getItem('goyek_night_mode_v1') === 'true' } catch { return false }
  })
  useEffect(() => {
    try { localStorage.setItem('goyek_night_mode_v1', String(nightMode)) } catch {}
  }, [nightMode])

  const [peek, setPeek] = useState<{ bufferId: string; page: number } | null>(null)

  const [sessions, setSessions] = useState<SplitSession[]>(() => {
    try {
      const saved = localStorage.getItem('goyek_sessions_v1')
      if (saved) return JSON.parse(saved)
    } catch {}
    return []
  })
  useEffect(() => {
    try { localStorage.setItem('goyek_sessions_v1', JSON.stringify(sessions)) } catch {}
  }, [sessions])

  const folders = rawFolders.map(f => ({
    ...f,
    itemCount: visibleRecents.filter(r => docFolders[r.path] === f.id).length
  }))

  const [modalConfig, setModalConfig] = useState<{
    title: string
    placeholder: string
    submitLabel: string
    onSubmit: (val: string) => void
  } | null>(null)

  function handleCreateFolder() {
    setModalConfig({
      title: 'New Folder',
      placeholder: 'Enter folder name...',
      submitLabel: 'Create',
      onSubmit: (name) => {
        const id = 'folder-' + Date.now()
        setRawFolders(prev => [...prev, { id, name }])
        setActiveCategory(id)
      }
    })
  }

  function handleDeleteFolder(folderId: string) {
    setRawFolders(prev => prev.filter(f => f.id !== folderId))
    setDocFolders(prev => {
      const next = { ...prev }
      for (const [k, v] of Object.entries(next)) {
        if (v === folderId) delete next[k]
      }
      return next
    })
    if (activeCategory === folderId) setActiveCategory('library')
  }

  function assignDocToFolder(path: string, folderId: string) {
    setDocFolders(prev => {
      const next = { ...prev }
      if (!folderId) delete next[path]
      else next[path] = folderId
      return next
    })
  }

  function handleRemoveDoc(path: string) {
    if (activeCategory !== 'library' && activeCategory !== 'all') {
      assignDocToFolder(path, '')
    } else {
      assignDocToFolder(path, '')
      setHiddenDocs(prev => prev.includes(path) ? prev : [...prev, path])
    }
  }
  async function handleInverse(p: number, x: number, y: number) {
    const synctex = activePath.replace(/\.pdf$/i, '.synctex.gz')
    try {
      const r = await window.go.main.App.InverseSearch(synctex, activePath, p, x, y)
      setStatus(`inverse -> ${r.file}:${r.line}`)
    } catch (e: any) {
      setStatus(`inverse p.${p} (no synctex): ${e}`)
    }
  }

  const refreshRecents = () =>
    wails(() => window.go.main.App.RecentDocs(20), []).then(r => setRecents(r || []))

  useEffect(() => { refreshRecents() }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return
      
      if (e.key === ':') {
        setCmdOpen(true)
        e.preventDefault()
      } else if (e.key === 'Tab') {
        setViewMode(v => v === 'dashboard' ? 'reader' : 'dashboard')
        e.preventDefault()
      } else if (e.key === 'o' && !e.ctrlKey && !e.metaKey) {
        pickFile()
        e.preventDefault()
      } else if (e.key === 'i' && !e.ctrlKey && !e.metaKey) {
        setNightMode(n => !n)
        e.preventDefault()
      } else if (e.key === 'p' && !e.ctrlKey && !e.metaKey) {
        togglePeek()
        e.preventDefault()
      } else if (e.key === 'F11') {
        toggleFullscreen()
        e.preventDefault()
      } else if (e.key === 'w' && e.ctrlKey) {
        setActivePaneIndex(i => (i + 1) % panes.length)
        e.preventDefault()
      } else if (e.key === '/') {
        setShowSearch(true)
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [panes.length])

  async function pickFile() {
    try {
      const p: string = await window.go.main.App.PickPDF('Open PDF')
      if (p) return openPath(p)
      return
    } catch {}
    document.getElementById('filepick')?.click()
  }

  async function addPdfToFolder() {
    try {
      const p: string = await window.go.main.App.PickPDF('Add PDF to Folder')
      if (p) {
        setHiddenDocs(prev => prev.filter(x => x !== p))
        await wails(() => window.go.main.App.SavePosition(p, 1, 1.4), null)
        if (activeCategory !== 'library' && activeCategory !== 'all') {
          assignDocToFolder(p, activeCategory)
        }
        setRecents(prev => {
          if (prev.some(r => r.path === p)) return prev
          return [{ path: p, lastPage: 1 }, ...prev]
        })
        refreshRecents()
        return
      }
      return
    } catch {}
    document.getElementById('filepick')?.click()
  }

  async function openPath(p: string) {
    setStatus('opening ' + p)
    setHiddenDocs(prev => prev.filter(x => x !== p))
    const b64: string = await window.go.main.App.ReadFileBase64(p)
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const existing = recents.find(r => r.path === p)
    const resumePage = existing?.lastPage && existing.lastPage > 0 ? existing.lastPage : 1
    const resumeZoom = existing?.lastZoom && existing.lastZoom > 0 ? existing.lastZoom : 1.4

    setBuffers(b => {
      if (!b.find(x => x.id === p)) return [...b, { id: p, path: p, data: bin.buffer }]
      return b
    })

    setPanes(ps => {
      const p2 = [...ps]
      p2[activePaneIndex].bufferId = p
      p2[activePaneIndex].page = resumePage
      p2[activePaneIndex].zoom = resumeZoom
      return p2
    })

    const info: any = await wails(() => window.go.main.App.OpenPDF(p), null)
    await wails(() => window.go.main.App.SavePosition(p, resumePage, resumeZoom), null)
    setStatus(info && info.name ? `${info.name} opened` : p)
    if (activeCategory !== 'library' && activeCategory !== 'all') {
      assignDocToFolder(p, activeCategory)
    }
    setViewMode('reader')
    refreshRecents()
  }

  function togglePeek() {
    if (peek) {
      setPeek(null)
    } else if (activePane?.bufferId) {
      setPeek({ bufferId: activePane.bufferId, page: activePane.page })
    }
  }

  function handleSaveSession() {
    const validPanes = panes.filter(p => p.bufferId)
    if (validPanes.length === 0) return
    setModalConfig({
      title: 'Save Split Session',
      placeholder: 'Session name (e.g. Textbook + Notes)...',
      submitLabel: 'Save',
      onSubmit: (name) => {
        const s: SplitSession = {
          id: 'sess-' + Date.now(),
          name,
          folderId: activeCategory !== 'library' && activeCategory !== 'all' ? activeCategory : '',
          panes: validPanes.map(p => ({ path: p.bufferId!, page: p.page, zoom: p.zoom }))
        }
        setSessions(prev => [s, ...prev])
        setStatus(`Saved session "${name}"`)
      }
    })
  }

  async function handleOpenSession(s: SplitSession) {
    setStatus(`Restoring "${s.name}"...`)
    const loadedBuffers: BufferInfo[] = []
    for (const sp of s.panes) {
      if (!buffers.find(b => b.id === sp.path) && !loadedBuffers.find(b => b.id === sp.path)) {
        try {
          const b64: string = await window.go.main.App.ReadFileBase64(sp.path)
          const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
          loadedBuffers.push({ id: sp.path, path: sp.path, data: bin.buffer })
        } catch {}
      }
    }
    if (loadedBuffers.length > 0) {
      setBuffers(b => [...b, ...loadedBuffers])
    }
    setPanes(s.panes.map((sp, idx) => ({
      id: `pane-${Date.now()}-${idx}`,
      bufferId: sp.path,
      page: sp.page,
      zoom: sp.zoom
    })))
    setActivePaneIndex(0)
    setViewMode('reader')
    setStatus(`Session "${s.name}" restored`)
  }

  function handleDeleteSession(id: string) {
    setSessions(prev => prev.filter(s => s.id !== id))
  }

  function onBrowserFile(f: File) {
    f.arrayBuffer().then(data => {
      setBuffers(b => {
        if (!b.find(x => x.id === f.name)) return [...b, { id: f.name, path: f.name, data }]
        return b
      })
      setPanes(ps => {
        const p2 = [...ps]
        p2[activePaneIndex].bufferId = f.name
        p2[activePaneIndex].page = 1
        return p2
      })
      setViewMode('reader')
      setStatus(f.name)
    })
  }

  function updateActivePane(changes: Partial<PaneState>) {
    setPanes(ps => {
      const p2 = [...ps]
      p2[activePaneIndex] = { ...p2[activePaneIndex], ...changes }
      return p2
    })
  }

  const activePane = panes[activePaneIndex]
  const activePath = activePane?.bufferId || ''

  // Auto-save reading position & zoom
  useEffect(() => {
    if (!activePath || viewMode !== 'reader') return
    const t = setTimeout(() => {
      wails(() => window.go.main.App.SavePosition(activePath, activePane.page, activePane.zoom), null)
      setRecents(prev => prev.map(r => r.path === activePath ? { ...r, lastPage: activePane.page, lastZoom: activePane.zoom } : r))
    }, 500)
    return () => clearTimeout(t)
  }, [activePath, activePane?.page, activePane?.zoom, viewMode])

  async function forwardSync() {
    const synctex = activePath.replace(/\.pdf$/i, '.synctex.gz')
    try {
      const r = await window.go.main.App.ForwardSearch(synctex, 'main.tex', texLine, 0)
      updateActivePane({ page: r.page })
      setStatus(`forward sync -> page ${r.page}`)
    } catch (e: any) {
      setStatus('forward sync failed: ' + e)
    }
  }

  async function compileTex() {
    setStatus('compiling.')
    try {
      const dir = activePath.replace(/[/\\][^/\\]+$/, '')
      const r = await window.go.main.App.CompileTex(dir, 'main.tex')
      setStatus(r.ok ? 'compiled -> ' + r.pdf : 'compile failed, see console')
      if (r.ok) openPath(r.pdf)
    } catch (e: any) {
      setStatus('latexmk not found? ' + e)
    }
  }

  function splitScreen() {
    if (panes.length >= 4) return
    setPanes(p => [...p, { id: 'pane-' + Date.now(), bufferId: null, page: 1, zoom: 1.4 }])
    setActivePaneIndex(panes.length)
    if (buffers.length > 0) {
      setPaletteMode('buffers')
      setCmdOpen(true)
    } else {
      pickFile() // Ask which PDF to choose
    }
  }

  function closeSplit() {
    if (panes.length <= 1) return
    setPanes(p => p.filter((_, i) => i !== activePaneIndex))
    setActivePaneIndex(0)
  }

  function closeBuffer(bufId: string) {
    const remaining = buffers.filter(b => b.id !== bufId)
    setBuffers(remaining)
    setPanes(ps => ps.map(p => p.bufferId === bufId ? { ...p, bufferId: remaining[0]?.id || null, page: 1 } : p))
    if (remaining.length === 0) setViewMode('dashboard')
  }

  function cycleBuffer(direction: 1 | -1) {
    if (buffers.length <= 1) return
    const currentIndex = buffers.findIndex(b => b.id === activePath)
    if (currentIndex === -1) return
    const nextIndex = (currentIndex + direction + buffers.length) % buffers.length
    updateActivePane({ bufferId: buffers[nextIndex].id, page: 1 })
  }

  const [isFullscreen, setIsFullscreen] = useState(false)

  function toggleFullscreen() {
    setIsFullscreen(prev => {
      if (prev) {
        window.runtime?.WindowUnfullscreen()
      } else {
        window.runtime?.WindowFullscreen()
      }
      return !prev
    })
  }

  const commands = [
    { id: 'open', label: 'Open PDF', shortcut: 'o', action: pickFile },
    { id: 'library', label: 'Switch Library / Reader', shortcut: 'Tab', action: () => setViewMode(v => v === 'dashboard' ? 'reader' : 'dashboard') },
    { id: 'new_folder', label: 'New Folder', action: handleCreateFolder },
    { id: 'search', label: 'Search in PDF', shortcut: '/', action: () => setShowSearch(true) },
    { id: 'goto_page', label: 'Go to page', action: () => {
      setModalConfig({
        title: 'Go to Page',
        placeholder: 'Enter page number...',
        submitLabel: 'Go',
        onSubmit: (p) => {
          const n = Number(p)
          if (!isNaN(n) && n > 0) updateActivePane({ page: n })
        }
      })
    }},
    { id: 'next_page', label: 'Next page', shortcut: 'J', action: () => updateActivePane({ page: activePane.page + 1 }) },
    { id: 'previous_page', label: 'Previous page', shortcut: 'K', action: () => updateActivePane({ page: Math.max(1, activePane.page - 1) }) },
    { id: 'goto_beginning', label: 'Go to first page', shortcut: 'gg', action: () => updateActivePane({ page: 1 }) },
    { id: 'goto_end', label: 'Go to last page', shortcut: 'G', action: () => updateActivePane({ page: 9999 }) },
    { id: 'zoom_in', label: 'Zoom In', shortcut: '+', action: () => updateActivePane({ zoom: Math.min(4, activePane.zoom + 0.2) }) },
    { id: 'zoom_out', label: 'Zoom Out', shortcut: '-', action: () => updateActivePane({ zoom: Math.max(0.5, activePane.zoom - 0.2) }) },
    { id: 'fit_width', label: 'Fit width', action: () => updateActivePane({ zoom: 1.5 }) },
    { id: 'fit_height', label: 'Fit height', action: () => updateActivePane({ zoom: 0.8 }) },
    { id: 'split', label: 'Split Screen', action: splitScreen },
    { id: 'close_split', label: 'Close Split', action: closeSplit },
    { id: 'focus_next_pane', label: 'Focus Next Pane', shortcut: 'Ctrl-w', action: () => setActivePaneIndex(i => (i + 1) % panes.length) },
    { id: 'bnext', label: 'Next Tab', shortcut: ':bnext', action: () => cycleBuffer(1) },
    { id: 'bprev', label: 'Previous Tab', shortcut: ':bprev', action: () => cycleBuffer(-1) },
    { id: 'save_session', label: 'Save Split Session', action: handleSaveSession },
    { id: 'night', label: 'Toggle Night Mode', shortcut: 'i', action: () => setNightMode(n => !n) },
    { id: 'pin', label: 'Pin / Unpin Reference Page', shortcut: 'p', action: togglePeek },
    { id: 'fullscreen', label: 'Toggle Fullscreen', shortcut: 'F11', action: toggleFullscreen },
    { id: 'quit', label: 'Quit', shortcut: ':q', action: () => window.runtime?.Quit() },
  ]

  const bufferCommands = [
    { id: 'open_new', label: 'Open New File...', action: () => { pickFile(); setPaletteMode('commands') } },
    ...buffers.map(b => ({
      id: b.path.split(/[/\\]/).pop() || b.path,
      label: b.path,
      action: () => {
        updateActivePane({ bufferId: b.id, page: 1 })
        setPaletteMode('commands')
      }
    }))
  ]

  const activeCommands = paletteMode === 'buffers' ? bufferCommands : commands;


  return (
    <>
      <CommandPalette
        isOpen={cmdOpen}
        onClose={() => { setCmdOpen(false); setTimeout(() => setPaletteMode('commands'), 200); }}
        commands={activeCommands}
      />

      <InputModal
        isOpen={!!modalConfig}
        title={modalConfig?.title || ''}
        placeholder={modalConfig?.placeholder || ''}
        submitLabel={modalConfig?.submitLabel}
        onClose={() => setModalConfig(null)}
        onSubmit={(val) => modalConfig?.onSubmit(val)}
      />

      <input type="file" id="filepick" accept="application/pdf" style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && onBrowserFile(e.target.files[0])} />

      {viewMode === 'dashboard' ? (
        <div className="craft-layout" style={{ paddingLeft: showSidebar ? 0 : 10 }}>
          <WorkspaceSidebar
            currentView={viewMode}
            onSelectView={setViewMode}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            onOpenCmdPalette={() => setCmdOpen(true)}
            onToggleSidebar={() => setShowSidebar(false)}
            onPickFile={pickFile}
            hasOpenDoc={!!activePath}
            categories={folders.map(f => ({ id: f.id, name: f.name, count: f.itemCount }))}
            onAddCategory={handleCreateFolder}
            collapsed={!showSidebar}
          />
          <WorkspaceDashboard
            activeCategory={activeCategory}
            activeCategoryName={
              activeCategory === 'library' ? 'Library' :
              activeCategory === 'all' ? 'All Files' :
              folders.find(f => f.id === activeCategory)?.name || 'Library'
            }
            recents={visibleRecents}
            folders={folders}
            sessions={sessions}
            docFolders={docFolders}
            onSelectFolder={(folderId) => setActiveCategory(folderId)}
            onOpenFile={openPath}
            onOpenSession={handleOpenSession}
            onDeleteSession={handleDeleteSession}
            onPickNewFile={
              activeCategory !== 'library' && activeCategory !== 'all'
                ? addPdfToFolder
                : pickFile
            }
            onAddFolder={handleCreateFolder}
            onDeleteFolder={handleDeleteFolder}
            onRemoveDoc={handleRemoveDoc}
            onAssignDocFolder={assignDocToFolder}
            onSwitchToReader={() => setViewMode('reader')}
            onQuit={() => window.runtime?.Quit()}
            hasOpenDoc={!!activePath}
            sidebarOpen={showSidebar}
            onToggleSidebar={() => setShowSidebar(true)}
          />
        </div>
      ) : (
        <div className="craft-reader-shell">
          {/* v.2 Connected Tab Strip */}
          <div className="v2-tabbar">
            <div className="v2-tabs-left">
              <button className="v2-home-btn" onClick={() => setViewMode('dashboard')} title="Library (Tab)">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </button>

              {buffers.map((b) => {
                const isActive = b.id === activePath
                const title = b.path.split(/[/\\]/).pop() || b.path
                return (
                  <div
                    key={b.id}
                    className={`v2-tab ${isActive ? 'active' : ''}`}
                    onClick={() => updateActivePane({ bufferId: b.id })}
                    title={b.path}
                  >
                    <span className="v2-tab-icon">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                    </span>
                    <span className="v2-tab-label">{title}</span>
                    <button
                      className="v2-tab-close"
                      title="Close tab"
                      onClick={(e) => {
                        e.stopPropagation()
                        closeBuffer(b.id)
                      }}
                    >
                      ×
                    </button>
                  </div>
                )
              })}

              <button className="v2-add-tab-btn" onClick={pickFile} title="Open another PDF (o)">+</button>
            </div>

            <div className="v2-controls-right">
              <div className="zen-page-pill" title="Current Page">
                <span>p.</span>
                <input
                  className="zen-page-input"
                  value={activePane?.page ?? 1}
                  onChange={(e) => updateActivePane({ page: Number(e.target.value) || 1 })}
                />
              </div>

              <div className="zen-zoom-capsule">
                <button onClick={() => updateActivePane({ zoom: Math.max(0.5, activePane.zoom - 0.2) })} title="Zoom Out (-)">−</button>
                <span className="zen-zoom-pct">{Math.round((activePane?.zoom ?? 1.4) * 100)}%</span>
                <button onClick={() => updateActivePane({ zoom: Math.min(4, activePane.zoom + 0.2) })} title="Zoom In (+)">+</button>
              </div>

              <button
                className={`zen-icon-btn ${nightMode ? 'active' : ''}`}
                onClick={() => setNightMode(n => !n)}
                title="Night Mode (i)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </button>

              <button
                className={`zen-icon-btn ${peek ? 'active' : ''}`}
                onClick={togglePeek}
                title="Pin Reference Page (p)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 17v5" />
                  <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
                </svg>
              </button>

              <button
                className="zen-icon-btn"
                onClick={handleSaveSession}
                title="Save Split Session"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </button>

              <button className="zen-split-btn" onClick={splitScreen} title="Split Screen">
                Split
              </button>

              <button className="craft-quit-btn" onClick={() => window.runtime?.Quit()} title="Quit (:q)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="craft-reader-card" style={{ borderTop: 'none', borderTopLeftRadius: buffers.length > 0 ? 12 : 14 }}>
            {/* Fullscreen Multi-pane PDF split view */}
            <div className="main-split" style={{
              flex: 1,
              background: '#262629',
              gridTemplateColumns: panes.length > 1 ? '1fr 1fr' : '1fr',
              gridTemplateRows: panes.length > 2 ? '1fr 1fr' : '1fr'
            }}>
              {panes.map((pane, i) => {
                const buf = buffers.find(b => b.id === pane.bufferId)
                const isFocused = i === activePaneIndex
                return (
                  <div
                    key={pane.id}
                    className={'viewer' + (isFocused && panes.length > 1 ? ' pane-focused' : '') + (nightMode ? ' night-mode' : '')}
                    onClick={() => setActivePaneIndex(i)}
                  >
                    <PdfCanvas
                      fileData={buf ? buf.data : null}
                      docPath={pane.bufferId || ''}
                      zoom={pane.zoom}
                      page={pane.page}
                      setPage={(p) => {
                        setPanes(prev => prev.map((pn, idx) => idx === i ? { ...pn, page: p } : pn))
                      }}
                      search={search}
                      onSelect={(t, p) => {
                        setLastSel({ text: t, page: p })
                        setStatus(`selected ${t.length} chars p.${p}`)
                      }}
                      onInverse={handleInverse}
                    />
                  </div>
                )
              })}
            </div>
          </div>
          {peek && (
            <PeekOverlay
              fileData={buffers.find(b => b.id === peek.bufferId)?.data || null}
              page={peek.page}
              nightMode={nightMode}
              onClose={() => setPeek(null)}
            />
          )}
        </div>
      )}

      {showSearch && (
        <div className="search-bar">
          <span>/</span>
          <input 
            autoFocus
            type="text" 
            placeholder="Search inside PDF..." 
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(e.currentTarget.value)
                setShowSearch(false)
              } else if (e.key === 'Escape') {
                setShowSearch(false)
              }
            }}
            onBlur={() => setShowSearch(false)}
          />
        </div>
      )}
    </>
  )
}
