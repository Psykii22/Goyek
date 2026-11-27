// Package synctex implements a minimal SyncTeX parser.
//
// Real .synctex.gz files map TeX source lines -> PDF page rectangles.
// Format overview (see synctex spec):
//   Input:<n>:<file>, {<n} ... }<n> blocks with x,y,w,h in scaled points (65781.76 per pt),
//   page numbers, and offsets. We parse enough for forward/inverse search:
//   forward: (texFile,line) -> nearest h/v block -> page+rect
//   inverse: (page,x,y in PDF points) -> nearest block -> texFile+line
//
// This is intentionally simple and dependency-free. It handles the common
// latexmk output. For exotic engines, fall back to `synctex view -i/-f` CLI.
package synctex

import (
	"bufio"
	"compress/gzip"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

const scale = 65781.76 // synctex units per TeX point; PDF point == TeX pt (1/72in)

type block struct {
	page int
	file int
	line int
	x, y float64 // top-left in pt
	w, h float64
}

type Service struct{}

func New() *Service { return &Service{} }

type Result struct {
	Page int     `json:"page"`
	X    float64 `json:"x"`
	Y    float64 `json:"y"`
}

type InverseResult struct {
	File string `json:"file"`
	Line int    `json:"line"`
}

func (s *Service) Forward(synctexPath, texFile string, line, _ int) (Result, error) {
	doc, err := parse(synctexPath)
	if err != nil {
		return Result{}, err
	}
	target := filepath.Base(texFile)
	best := -1
	for i, b := range doc.blocks {
		fn := filepath.Base(doc.inputs[b.file])
		if target != "" && !strings.EqualFold(fn, target) && doc.inputs[b.file] != texFile {
			continue
		}
		if b.line == line {
			return Result{Page: b.page, X: b.x, Y: b.y}, nil
		}
		if b.line <= line {
			if best == -1 || doc.blocks[best].line < b.line {
				best = i
			}
		}
	}
	if best == -1 {
		return Result{}, fmt.Errorf("no synctex block for %s:%d", texFile, line)
	}
	b := doc.blocks[best]
	return Result{Page: b.page, X: b.x, Y: b.y}, nil
}

func (s *Service) Inverse(synctexPath, _ string, page int, x, y float64) (InverseResult, error) {
	doc, err := parse(synctexPath)
	if err != nil {
		return InverseResult{}, err
	}
	best := -1
	bestD := 1e18
	for i, b := range doc.blocks {
		if b.page != page {
			continue
		}
		cx, cy := b.x+b.w/2, b.y+b.h/2
		dx, dy := cx-x, cy-y
		d := dx*dx + dy*dy
		if d < bestD {
			bestD = d
			best = i
		}
	}
	if best == -1 {
		return InverseResult{}, fmt.Errorf("no synctex block on page %d", page)
	}
	b := doc.blocks[best]
	return InverseResult{File: doc.inputs[b.file], Line: b.line}, nil
}

type doc struct {
	inputs map[int]string
	blocks []block
}

func parse(path string) (*doc, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var sc *bufio.Scanner
	if strings.HasSuffix(path, ".gz") {
		z, err := gzip.NewReader(f)
		if err != nil {
			return nil, err
		}
		defer z.Close()
		sc = bufio.NewScanner(z)
	} else {
		sc = bufio.NewScanner(f)
	}
	sc.Buffer(make([]byte, 1024*1024), 1024*1024)
	d := &doc{inputs: map[int]string{}}
	curPage := 1
	curFile := 0
	for sc.Scan() {
		line := sc.Text()
		switch {
		case strings.HasPrefix(line, "Input:"):
			// Input:1:/abs/path.tex
			rest := strings.TrimPrefix(line, "Input:")
			parts := strings.SplitN(rest, ":", 2)
			if len(parts) == 2 {
				n, _ := strconv.Atoi(parts[0])
				d.inputs[n] = parts[1]
			}
		case strings.HasPrefix(line, "{") && strings.Contains(line, "page"):
			// {1 ... page marker; format varies by version, grab leading number
			n := 0
			fmt.Sscanf(line, "{%d", &n)
			if n > 0 {
				curPage = n
			}
		case strings.HasPrefix(line, "[") || strings.HasPrefix(line, "("):
			// sheet/content markers - ignore
		case len(line) > 0 && (line[0] == 'x' || line[0] == 'g' || line[0] == 'h' || line[0] == 'v' || line[0] == 'k'):
			// h123,456:..., v..., x..., g...  format: <type><file>,<line>:<x>,<y>:<w>,<h>,...
			b, ok := parseBlock(line, curPage)
			if ok {
				if b.file == 0 {
					b.file = curFile
				}
				d.blocks = append(d.blocks, b)
			}
		case strings.HasPrefix(line, "<"):
			// file open: <1 etc - track current
			n := 0
			fmt.Sscanf(line, "<%d", &n)
			if n > 0 {
				curFile = n
			}
		}
	}
	return d, sc.Err()
}

// Example: h1,42:100000,200000:30000,40000,0
func parseBlock(line string, page int) (block, bool) {
	var b block
	b.page = page
	// strip leading type char
	if len(line) < 2 {
		return b, false
	}
	rest := line[1:]
	// file,line:x,y:w,h,...
	colon := strings.Split(rest, ":")
	if len(colon) < 3 {
		return b, false
	}
	fl := strings.SplitN(colon[0], ",", 2)
	if len(fl) == 2 {
		b.file, _ = strconv.Atoi(fl[0])
		b.line, _ = strconv.Atoi(fl[1])
	}
	xy := strings.SplitN(colon[1], ",", 2)
	wh := strings.SplitN(colon[2], ",", 2)
	if len(xy) == 2 && len(wh) == 2 {
		x, _ := strconv.ParseFloat(strings.TrimSpace(xy[0]), 64)
		y, _ := strconv.ParseFloat(strings.TrimSpace(xy[1]), 64)
		w, _ := strconv.ParseFloat(strings.TrimSpace(strings.Split(wh[0], ",")[0]), 64)
		h, _ := strconv.ParseFloat(strings.TrimSpace(strings.Split(wh[1], ",")[0]), 64)
		b.x, b.y, b.w, b.h = x/scale, y/scale, w/scale, h/scale
		return b, true
	}
	return b, false
}
