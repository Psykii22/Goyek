# PDF Reader (Goyek)

A lightweight, offline desktop PDF reader built with **Go**, **Wails v2**, and **React / TypeScript** — designed around a clean dark interface, folder organization, and split-screen reading without bloat.

---

## Features

- **Minimal Dark Library & Folders:** Organize PDFs into persistent folders without moving or duplicating files on disk.
- **`v.2` Connected Tab Strip:** Switch between open PDFs, open multiple documents at once, or jump back to your Library.
- **Multi-Pane Split Screen & Saved Sessions:** View up to 4 PDFs side-by-side (`1x1`, `1x2`, `2x2`) and save your split layout + exact page numbers as a 1-click session.
- **Smart Night Mode (`i`):** Soft dark-paper filter (`invert` + `hue-rotate`) that removes harsh white glare while keeping diagrams readable.
- **Draggable Pin Window (`p`):** Pin any reference page (formulas, tables, diagrams) into a movable floating window while scrolling the main document.
- **Auto-Save Reading Position:** Automatically saves your last page and zoom per PDF in SQLite (`goyek.db`) and resumes where you left off.
- **In-Document Search (`/`):** Fast search bar to highlight matching pages inside the active PDF.
- **Command Palette (`:`):** Quick keyboard runner for all reader, split, tab, and folder actions.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Tab` | Switch between Library and Reader |
| `o` | Open PDF |
| `:` | Open Command Palette |
| `/` | Search inside PDF |
| `J` / `K` | Next / Previous page |
| `gg` / `G` | Jump to first / last page |
| `+` / `-` | Zoom in / out |
| `i` | Toggle Night Mode |
| `p` | Pin / Unpin current page |
| `Ctrl + w` | Focus next split pane |
| `F11` | Toggle Fullscreen |

---

## Tech Stack

- **Desktop Runtime:** [Wails v2](https://wails.io/) (Go + WebView2)
- **Frontend:** React 18, TypeScript, Vite, [PDF.js](https://mozilla.github.io/pdf.js/)
- **Persistence:** Pure-Go SQLite (`modernc.org/sqlite`) + `localStorage`

---

## Build from Source

### Prerequisites
- [Go](https://go.dev/) 1.21+
- [Node.js](https://nodejs.org/) 18+
- [Wails CLI v2](https://wails.io/docs/gettingstarted/installation)

### Run in Development
```bash
wails dev
```

### Build Production Executable
```bash
wails build
```
The compiled binary will be created at `build/bin/goyek.exe`.
