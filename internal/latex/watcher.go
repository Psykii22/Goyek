package latex

import (
	"bytes"
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"github.com/fsnotify/fsnotify"
)

type CompileResult struct {
	OK     bool   `json:"ok"`
	Log    string `json:"log"`
	PDF    string `json:"pdf"`
	Synctex string `json:"synctex"`
}

type Watcher struct {
	w    *fsnotify.Watcher
	emit func(event string, payload any)
}

func New() *Watcher { return &Watcher{} }

func (w *Watcher) SetEmit(fn func(string, any)) { w.emit = fn }

func (w *Watcher) emitEvent(name string, payload any) {
	if w.emit != nil {
		w.emit(name, payload)
	}
}

// Watch watches *.tex under dir and emits "latex:changed".
// React then calls CompileTex (or latexmk -pvc does it externally).
func (w *Watcher) Watch(dir string, ctx context.Context) error {
	if w.w != nil {
		_ = w.w.Close()
	}
	fw, err := fsnotify.NewWatcher()
	if err != nil {
		return err
	}
	w.w = fw
	if err := filepath.WalkDir(dir, func(p string, d os.DirEntry, err error) error {
		if err == nil && d.IsDir() {
			_ = fw.Add(p)
		}
		return nil
	}); err != nil {
		return err
	}
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case ev, ok := <-fw.Events:
				if !ok {
					return
				}
				if strings.HasSuffix(ev.Name, ".tex") {
					w.emitEvent("latex:changed", map[string]string{"file": ev.Name})
				}
			case <-fw.Errors:
				return
			}
		}
	}()
	return nil
}

// Compile runs latexmk once and returns tail of log + expected outputs.
func Compile(dir, entry string) (CompileResult, error) {
	if entry == "" {
		entry = "main.tex"
	}
	cmd := exec.Command("latexmk", "-pdf", "-synctex=1", "-interaction=nonstopmode", entry)
	cmd.Dir = dir
	var buf bytes.Buffer
	cmd.Stdout = &buf
	cmd.Stderr = &buf
	err := cmd.Run()
	log := buf.String()
	if len(log) > 8000 {
		log = log[len(log)-8000:]
	}
	base := strings.TrimSuffix(entry, ".tex")
	res := CompileResult{
		OK:      err == nil,
		Log:     log,
		PDF:     filepath.Join(dir, base+".pdf"),
		Synctex: filepath.Join(dir, base+".synctex.gz"),
	}
	return res, nil
}
