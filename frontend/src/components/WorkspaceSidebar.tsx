import React from 'react'

type Props = {
  currentView: 'dashboard' | 'reader'
  onSelectView: (view: 'dashboard' | 'reader') => void
  activeCategory: string
  onSelectCategory: (cat: string) => void
  onOpenCmdPalette: () => void
  onToggleSidebar: () => void
  onPickFile: () => void
  hasOpenDoc: boolean
  categories: { id: string; name: string; count: number }[]
  onAddCategory: () => void
  collapsed?: boolean
}

export default function WorkspaceSidebar({
  currentView,
  onSelectView,
  activeCategory,
  onSelectCategory,
  onOpenCmdPalette,
  onToggleSidebar,
  onPickFile,
  hasOpenDoc,
  categories,
  onAddCategory,
  collapsed = false
}: Props) {
  return (
    <aside className={`craft-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Workspace / App Selector Row & Sidebar Collapse Button */}
      <div className="craft-sidebar-top">
        <div className="craft-workspace-row" style={{ flex: 1 }} onClick={onOpenCmdPalette} title="Press : for commands">
          <div className="craft-ws-icon">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </div>
          <span className="craft-ws-name">PDF Reader</span>
        </div>
        <button className="craft-icon-btn" onClick={onToggleSidebar} title="Close Sidebar">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <line x1="9" y1="3" x2="9" y2="21" />
          </svg>
        </button>
      </div>

      {/* Primary Pill Navigation */}
      <nav className="craft-nav">
        <button
          className={`craft-nav-pill ${currentView === 'dashboard' && activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => {
            onSelectCategory('all')
            onSelectView('dashboard')
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>All Files</span>
        </button>

        <button
          className={`craft-nav-pill ${currentView === 'dashboard' && activeCategory === 'library' ? 'active' : ''}`}
          onClick={() => {
            onSelectCategory('library')
            onSelectView('dashboard')
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          <span>Library</span>
        </button>

        <button
          className={`craft-nav-pill ${currentView === 'reader' ? 'active' : ''}`}
          onClick={() => {
            if (hasOpenDoc) onSelectView('reader')
            else onPickFile()
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="12" y1="3" x2="12" y2="21" />
          </svg>
          <span>{hasOpenDoc ? 'Active Reader' : 'Open PDF'}</span>
        </button>
      </nav>

      {/* Folders Section */}
      <div className="craft-folders-section">
        <div className="craft-section-header">
          <span className="craft-section-title">Folders <span className="chevron-sm">›</span></span>
          <button className="craft-plus-btn" onClick={onAddCategory} title="New Folder">+</button>
        </div>

        <div className="craft-folder-list">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`craft-folder-item ${currentView === 'dashboard' && activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => {
                onSelectCategory(cat.id)
                onSelectView('dashboard')
              }}
            >
              <span className="craft-hash">#</span>
              <span className="craft-folder-name">{cat.name}</span>
              {cat.count > 0 && <span className="craft-folder-count">{cat.count}</span>}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
