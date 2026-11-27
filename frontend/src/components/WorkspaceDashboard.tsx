import React, { useState } from 'react'

export type FolderItem = {
  id: string
  name: string
  itemCount: number
}

export type SplitSession = {
  id: string
  name: string
  folderId: string
  panes: { path: string; page: number; zoom: number }[]
}

type Props = {
  activeCategory: string
  activeCategoryName: string
  recents: any[]
  folders: FolderItem[]
  sessions: SplitSession[]
  docFolders: Record<string, string>
  onSelectFolder: (folderId: string) => void
  onOpenFile: (path: string) => void
  onOpenSession: (session: SplitSession) => void
  onDeleteSession: (sessionId: string) => void
  onPickNewFile: () => void
  onAddFolder: () => void
  onDeleteFolder: (folderId: string) => void
  onRemoveDoc: (path: string) => void
  onAssignDocFolder: (path: string, folderId: string) => void
  onSwitchToReader?: () => void
  onQuit?: () => void
  hasOpenDoc?: boolean
  sidebarOpen?: boolean
  onToggleSidebar?: () => void
}

export default function WorkspaceDashboard({
  activeCategory,
  activeCategoryName,
  recents,
  folders,
  sessions,
  docFolders,
  onSelectFolder,
  onOpenFile,
  onOpenSession,
  onDeleteSession,
  onPickNewFile,
  onAddFolder,
  onDeleteFolder,
  onRemoveDoc,
  onAssignDocFolder,
  onSwitchToReader,
  onQuit,
  hasOpenDoc,
  sidebarOpen = true,
  onToggleSidebar
}: Props) {
  const [activeTab, setActiveTab] = useState<'content' | 'recent'>('content')
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({})

  const isInsideFolder = activeCategory !== 'library' && activeCategory !== 'all'

  const toggleCheck = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setCheckedIds(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const visibleFiles = isInsideFolder
    ? recents.filter(r => docFolders[r.path] === activeCategory)
    : activeTab === 'recent'
      ? recents
      : recents.filter(r => !docFolders[r.path])

  const visibleSessions = isInsideFolder
    ? sessions.filter(s => s.folderId === activeCategory)
    : sessions

  return (
    <main className="craft-main-panel">
      {/* Subtle Top Nav Arrows */}
      <div className="craft-panel-top">
        <div className="craft-history-arrows">
          {!sidebarOpen && onToggleSidebar && (
            <button className="craft-icon-btn" onClick={onToggleSidebar} title="Open Sidebar">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>
          )}
          <button
            className="craft-arrow-btn"
            onClick={() => onSelectFolder('library')}
            title="Back to Library"
            style={{ opacity: isInsideFolder ? 1 : 0.4 }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        <div className="craft-panel-top-right">
          {hasOpenDoc && (
            <button className="craft-subtle-btn" onClick={onSwitchToReader}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="12" y1="3" x2="12" y2="21" />
              </svg>
              <span>Reader</span>
            </button>
          )}
          {onQuit && (
            <button className="craft-quit-btn" onClick={onQuit} title="Quit (:q)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Header with Circular + Button, Divider, and Bold Title */}
      <div className="craft-hero-header">
        <div className="craft-title-row">
          <button
            className="craft-circle-add"
            onClick={onPickNewFile}
            title={isInsideFolder ? `Add PDF to ${activeCategoryName}` : 'Open PDF'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <span className="craft-title-divider" />
          <h1 className="craft-page-title">{activeCategoryName || 'Library'}</h1>
        </div>

        {/* Pill Tabs: Content / Recent */}
        <div className="craft-pill-tabs">
          <button
            className={`craft-tab-pill ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
            <span>Content</span>
          </button>
          <button
            className={`craft-tab-pill ${activeTab === 'recent' ? 'active' : ''}`}
            onClick={() => setActiveTab('recent')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>Recent</span>
          </button>
          <button className="craft-tab-pill" onClick={onAddFolder}>
            <span>+ New Folder</span>
          </button>
        </div>
      </div>

      {/* Flat List Table with Checkboxes */}
      <div className="craft-list-container">
        <div className="craft-list-header">
          <span className="craft-checkbox-box header-box" />
          <span className="craft-col-name">Name</span>
        </div>

        <div className="craft-list-body">
          {/* Show Folders when at root (Library / All Files) and on Content tab */}
          {!isInsideFolder && activeTab === 'content' && folders.map((folder) => {
            const isChecked = !!checkedIds[folder.id]
            return (
              <div
                key={folder.id}
                className="craft-list-row"
                onClick={() => onSelectFolder(folder.id)}
              >
                <span
                  className={`craft-checkbox-box ${isChecked ? 'checked' : ''}`}
                  onClick={(e) => toggleCheck(e, folder.id)}
                >
                  {isChecked && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </span>

                <span className="craft-badge-folder">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                  </svg>
                </span>

                <span className="craft-row-title">{folder.name}</span>
                <span className="craft-row-meta">{folder.itemCount} {folder.itemCount === 1 ? 'item' : 'items'}</span>
                <button
                  className="craft-row-del"
                  title="Delete folder"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteFolder(folder.id)
                  }}
                >
                  ×
                </button>
              </div>
            )
          })}

          {/* Saved Split Sessions */}
          {activeTab === 'content' && visibleSessions.map((sess) => (
            <div
              key={sess.id}
              className="craft-list-row"
              onClick={() => onOpenSession(sess)}
              title={`Restore ${sess.panes.length} split pane(s)`}
            >
              <span className="craft-checkbox-box" onClick={(e) => e.stopPropagation()} />
              <span className="craft-badge-split">SPLIT</span>
              <span className="craft-row-title">{sess.name}</span>
              <span className="craft-row-meta">{sess.panes.length}p</span>
              <button
                className="craft-row-del"
                title="Delete session"
                onClick={(e) => {
                  e.stopPropagation()
                  onDeleteSession(sess.id)
                }}
              >
                ×
              </button>
            </div>
          ))}

          {/* Real PDFs from SQLite */}
          {visibleFiles.map((r, idx) => {
            const id = `doc-${idx}`
            const isChecked = !!checkedIds[id]
            const fileName = r.path.split(/[/\\]/).pop() || r.path
            return (
              <div
                key={r.path}
                className="craft-list-row"
                onClick={() => onOpenFile(r.path)}
                title={r.path}
              >
                <span
                  className={`craft-checkbox-box ${isChecked ? 'checked' : ''}`}
                  onClick={(e) => toggleCheck(e, id)}
                >
                  {isChecked && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </span>

                <span className="craft-badge-file">PDF</span>
                <span className="craft-row-title">{fileName}</span>

                <span className="craft-row-meta">p.{r.lastPage || 1}</span>
                <button
                  className="craft-row-del"
                  title={isInsideFolder ? 'Remove from folder' : 'Remove from list'}
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemoveDoc(r.path)
                  }}
                >
                  ×
                </button>
              </div>
            )
          })}

          {visibleFiles.length === 0 && visibleSessions.length === 0 && (isInsideFolder || activeTab === 'recent') && (
            <div className="craft-empty-hint">
              {isInsideFolder
                ? <>No PDFs in <b>{activeCategoryName}</b> yet. Click <b>+</b> to open one here, or assign one from All Files.</>
                : <>No recent PDFs yet. Click the <b>+</b> button above or press <code>o</code> to open a PDF.</>}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
