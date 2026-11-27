// Package compare builds an offline contradiction / agreement table across
// papers from pasted text. No embeddings, no cloud: keyword stances.
package compare

import (
	"regexp"
	"strings"
)

type DocInput struct {
	Name string `json:"name"`
	Text string `json:"text"`
}

type Row struct {
	Topic  string   `json:"topic"`
	PerDoc []string `json:"perDoc"`
	Stance string   `json:"stance"` // agree | contrast | mixed | unknown
}

type Table struct {
	Docs []string `json:"docs"`
	Rows []Row    `json:"rows"`
}

var topics = []string{"method", "dataset", "result", "limitation", "baseline"}

var contrastRe = regexp.MustCompile(`(?i)\b(however|in contrast|whereas|fails?|outperform|contradict|opposite|worse|better than)\b`)
var agreeRe = regexp.MustCompile(`(?i)\b(consistent with|confirm|agree|similarly|reproduc|follow|support)\b`)

func firstSentenceWith(text, topic string) string {
	low := strings.ToLower(text)
	idx := strings.Index(low, topic)
	if idx < 0 {
		return "—"
	}
	start := strings.LastIndex(text[:idx], ". ")
	if start < 0 {
		start = 0
	} else {
		start += 2
	}
	end := strings.Index(text[idx:], ".")
	if end < 0 {
		end = len(text)
	} else {
		end = idx + end + 1
	}
	s := strings.TrimSpace(text[start:end])
	s = strings.ReplaceAll(s, "\n", " ")
	if len(s) > 180 {
		s = s[:180] + "…"
	}
	return s
}

func stanceOf(cells []string) string {
	c, a := 0, 0
	for _, s := range cells {
		if contrastRe.MatchString(s) {
			c++
		}
		if agreeRe.MatchString(s) {
			a++
		}
	}
	switch {
	case c > 0 && a > 0:
		return "mixed"
	case c > 0:
		return "contrast"
	case a > 0:
		return "agree"
	default:
		return "unknown"
	}
}

func Compare(docs []DocInput) Table {
	names := make([]string, len(docs))
	for i, d := range docs {
		names[i] = d.Name
	}
	var rows []Row
	for _, t := range topics {
		cells := make([]string, len(docs))
		hit := false
		for i, d := range docs {
			cells[i] = firstSentenceWith(d.Text, t)
			if cells[i] != "—" {
				hit = true
			}
		}
		if !hit {
			continue
		}
		rows = append(rows, Row{Topic: t, PerDoc: cells, Stance: stanceOf(cells)})
	}
	return Table{Docs: names, Rows: rows}
}
