package main

import (
	"context"
	"os"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"goyek/internal/annot"
	"goyek/internal/compare"
	"goyek/internal/documents"
	"goyek/internal/evidence"
	"goyek/internal/extract"
	"goyek/internal/latex"
	"goyek/internal/latexfix"
	"goyek/internal/library"
	"goyek/internal/synctex"
)

// App is the single struct bound to the React frontend.
// All exported methods become async JS functions.
type App struct {
	ctx   context.Context
	Docs  *documents.Service
	Lib   *library.Store
	Annot *annot.Store
	Sync  *synctex.Service
	Latex *latex.Watcher
}

func NewApp() *App {
	lib, _ := library.Open(dataDir("goyek.db"))
	ann, _ := annot.Open(dataDir("goyek.db"))
	return &App{
		Docs:  documents.New(),
		Lib:   lib,
		Annot: ann,
		Sync:  synctex.New(),
		Latex: latex.New(),
	}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	a.Latex.SetEmit(func(event string, payload any) {
		// Push to frontend: frontend listens via window.runtime.EventsOn
		// event names: "latex:changed", "latex:compiled", "latex:error"
		_ = event
		_ = payload
		// NOTE: real emit wired in main.go once wails runtime is available.
		// Kept as hook so service stays testable without wails import.
	})
}

// ---- Document API (called from React) ----

func (a *App) PickPDF(title string) (string, error) {
	if title == "" {
		title = "Open PDF"
	}
	return runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title: title,
		Filters: []runtime.FileFilter{
			{DisplayName: "PDF Files (*.pdf)", Pattern: "*.pdf"},
		},
	})
}

func (a *App) OpenPDF(path string) (documents.Info, error) {
	return a.Docs.Open(path)
}

func (a *App) ReadFileBase64(path string) (string, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	return documents.ToBase64(b), nil
}

func (a *App) GetTOC(pdfPath string) ([]documents.TOCEntry, error) {
	// TOC is extracted in frontend via pdf.js for MVP.
	// This hook exists so we can move it to Go (MuPDF) later without changing JS API.
	return []documents.TOCEntry{}, nil
}

// ---- Library API ----

func (a *App) RecentDocs(limit int) ([]library.Record, error) {
	return a.Lib.Recent(limit)
}

func (a *App) SavePosition(path string, page int, zoom float64) error {
	return a.Lib.SavePosition(path, page, zoom)
}

// ---- Marks / Bookmarks (Sioyek parity) ----

func (a *App) SetMark(doc, name string, page int, x, y float64) error {
	return a.Lib.SetMark(doc, name, page, x, y)
}

func (a *App) GetMark(doc, name string) (library.Mark, error) {
	return a.Lib.GetMark(doc, name)
}

func (a *App) AddBookmark(doc, title string, page int) error {
	return a.Lib.AddBookmark(doc, title, page)
}

func (a *App) ListBookmarks(doc string) ([]library.Bookmark, error) {
	return a.Lib.ListBookmarks(doc)
}

// ---- Highlights ----

func (a *App) AddHighlight(h annot.Highlight) error {
	return a.Annot.Add(h)
}

func (a *App) ListHighlights(doc string) ([]annot.Highlight, error) {
	return a.Annot.List(doc)
}

// ---- SyncTeX ----

func (a *App) ForwardSearch(synctexPath, texFile string, line, col int) (synctex.Result, error) {
	return a.Sync.Forward(synctexPath, texFile, line, col)
}

func (a *App) InverseSearch(synctexPath, pdfPath string, page int, x, y float64) (synctex.InverseResult, error) {
	return a.Sync.Inverse(synctexPath, pdfPath, page, x, y)
}

// ---- LaTeX live loop ----

func (a *App) WatchTex(dir string) error {
	return a.Latex.Watch(dir, a.ctx)
}

func (a *App) CompileTex(dir, entry string) (latex.CompileResult, error) {
	return latex.Compile(dir, entry)
}

// ---- Unique: grounded research copilot (offline) ----

func (a *App) ExplainSelection(doc string, page int, selection, question, fullText string) (evidence.Explanation, error) {
	return evidence.Explain(doc, page, selection, question, fullText), nil
}

func (a *App) SaveEvidence(h annot.Highlight) error {
	return a.Annot.Add(h)
}

func (a *App) CompareDocs(docs []compare.DocInput) (compare.Table, error) {
	return compare.Compare(docs), nil
}

func (a *App) FindCaptions(text string) ([]extract.Caption, error) {
	out := extract.FindCaptions(text)
	if out == nil {
		out = []extract.Caption{}
	}
	return out, nil
}

func (a *App) ExportCode(kind, label, rawText string) (string, error) {
	return extract.ExportCode(kind, label, rawText), nil
}

func (a *App) DiagnoseLatex(log, tex string) (latexfix.Diagnosis, error) {
	return latexfix.Diagnose(log, tex), nil
}

func (a *App) AutoFixLatex(dir, entry string) (latexfix.Proof, error) {
	return latexfix.AutoFix(dir, entry)
}

func dataDir(name string) string {
	d, _ := os.UserCacheDir()
	if d == "" {
		return name
	}
	_ = os.MkdirAll(d+"/goyek", 0755)
	return d + "/goyek/" + name
}
