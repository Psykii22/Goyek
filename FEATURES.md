# PDF Reader — Features & Lightweight Roadmap

A simple, fast, offline desktop PDF viewer built with **Go**, **Wails v2**, and **React / TypeScript** — focused on clean reading, split-screen viewing, and zero bloat.

---

## 1. Features You Have Right Now

### Library & Folder Organization
- **Clean Dark Inset UI:** Matte `#111112` outer frame with a `#1b1b1d` rounded main panel, pill navigation, and crisp `Inter` typography.
- **Smooth Collapsible Sidebar:** Animated collapse/expand (`0.22s`) with **All Files**, **Library**, **Active Reader**, and custom **Folders**.
- **Working Persistent Folders:**
  - Create folders via the themed `InputModal` (`+` in the sidebar or `+ New Folder`).
  - Delete folders with the hover `×` button.
  - Click any folder to view only the PDFs inside it; use `<` to return to the Library.
  - Click `+` inside a folder to add a PDF directly into that folder, or move any PDF using its folder dropdown.
  - Remove PDFs from a folder or from the list using the hover `×` button.
  - Folders and assignments persist across restarts (`localStorage`), with recent files stored in SQLite (`goyek.db`).

### PDF Reader & Split Screen
- **Multi-Pane Split Screen:** View up to 4 PDFs side-by-side (`1x1`, `1x2`, `2x2` grid) via `Split` or `:split` / `:close_split`, with independent zoom and page state per pane.
- **High-DPI PDF Rendering & Text Selection:** Crisp `PDF.js` rendering, selectable text layer, copy/highlight popup, and persistent highlights.
- **In-Document Search (`/`):** Clean bottom search bar that highlights matching pages.
- **Command Palette (`:`):** Quick keyboard command runner and open-buffer switcher.
- **Keyboard Shortcuts:** `Tab` (Library ↔ Reader), `o` (open PDF), `:` (commands), `/` (search), `F11` (fullscreen), `Ctrl-W` (switch split pane).

---

## 2. Lightweight Features You Can Add Next (Zero Bloat)

### Essential Reading Comfort
- **Dark / Night Reading Mode (Invert PDF):** One-click or shortcut (`i`) CSS filter to invert bright white PDF pages into soft dark pages for late-night reading.
- **Auto-Save Last Page & Zoom:** Automatically call `SavePosition` as you scroll or zoom so reopening any PDF lands on the exact page and zoom level you left off on.
- **Fit-to-Width & Fit-to-Page (`w` / `f`):** Smart zoom presets that automatically size the PDF to fill the pane width or height when resizing or splitting panes.
- **Next / Previous Search Match (`n` / `N`):** Jump directly between highlighted search matches and show match count (e.g., `3 / 12`) in the search bar.
- **Virtualized Page Rendering:** Only render visible pages (±2 buffer) instead of all pages at once — keeps RAM low and makes 500+ page textbooks open instantly.

### Simple Library & Navigation
- **Bulk Actions via Checkboxes:** Use the checkboxes already on each row to select multiple PDFs and move them to a folder or remove them all at once.
- **Drag-and-Drop PDFs:** Drop a `.pdf` file from Windows Explorer onto the window (or onto a folder) to open or file it immediately.
- **Quick Filter / Search in Library:** Filter your PDFs by filename right inside the Library view.
- **Rename Folders:** Double-click or click a rename icon on any folder to rename it using `InputModal`.
- **Table of Contents (TOC) Popup:** A lightweight floating outline (`t` or `:toc`) using PDF.js bookmarks so you can jump straight to chapters without adding a permanent sidebar.
- **Keyboard Page Navigation (`J` / `K` / `gg` / `G`):** Scroll smoothly or jump to the first/last page without touching the mouse.
- **Pin / Remove Old Bloat:** Optionally hide unused backend modules (LaTeX/SyncTeX/Research panels) from the command palette if you only want a pure PDF viewer.
