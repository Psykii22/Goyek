// Package evidence implements grounded, offline-first explanations.
//
// Every claim returned must point at a concrete location (doc + page +
// quoted text). If nothing supports the answer, the result says so instead
// of hallucinating — this is the core differentiator vs chat summarizers.
package evidence

import (
	"regexp"
	"sort"
	"strings"
)

type Claim struct {
	Text  string `json:"text"`
	Page  int    `json:"page"`
	Quote string `json:"quote"`
}

type Explanation struct {
	Summary string  `json:"summary"`
	Claims  []Claim `json:"claims"`
	Trusted bool    `json:"trusted"` // false when no grounding found
}

var sentSplit = regexp.MustCompile(`(?m)([^.!?]+[.!?])`)

func keywords(s string) []string {
	stop := map[string]bool{
		"the": true, "a": true, "an": true, "of": true, "in": true, "on": true,
		"and": true, "or": true, "to": true, "is": true, "are": true, "what": true,
		"why": true, "how": true, "does": true, "do": true, "this": true, "that": true,
		"it": true, "for": true, "with": true, "by": true, "as": true,
	}
	var out []string
	for _, w := range strings.Fields(strings.ToLower(s)) {
		w = strings.Trim(w, ".,!?;:\"'()[]")
		if len(w) < 3 || stop[w] {
			continue
		}
		out = append(out, w)
	}
	return out
}

func sentences(text string) []string {
	ms := sentSplit.FindAllString(strings.ReplaceAll(text, "\n", " "), -1)
	var out []string
	for _, m := range ms {
		m = strings.TrimSpace(m)
		if len(m) > 20 {
			out = append(out, m)
		}
	}
	return out
}

// Explain finds up to 3 supporting sentences for question+selection inside
// fullText. Page is the selection page; supporting sentences found elsewhere
// keep the same page estimate unless the caller supplies per-page text.
func Explain(doc string, page int, selection, question, fullText string) Explanation {
	if strings.TrimSpace(selection) == "" && strings.TrimSpace(question) == "" {
		return Explanation{Summary: "Select text or ask a question first.", Trusted: false}
	}
	keys := append(keywords(selection), keywords(question)...)
	if len(keys) == 0 {
		keys = keywords(selection)
	}
	corpus := fullText
	if strings.TrimSpace(corpus) == "" {
		corpus = selection
	}
	sents := sentences(corpus)
	type scored struct {
		s string
		n int
	}
	var ss []scored
	for _, s := range sents {
		low := strings.ToLower(s)
		n := 0
		for _, k := range keys {
			if strings.Contains(low, k) {
				n++
			}
		}
		if n > 0 {
			ss = append(ss, scored{s, n})
		}
	}
	sort.Slice(ss, func(i, j int) bool { return ss[i].n > ss[j].n })
	if len(ss) == 0 {
		return Explanation{
			Summary: "No supporting passage found in this document — not answering.",
			Trusted: false,
		}
	}
	if len(ss) > 3 {
		ss = ss[:3]
	}
	claims := make([]Claim, 0, len(ss))
	for _, s := range ss {
		q := s.s
		if len(q) > 220 {
			q = q[:220] + "…"
		}
		claims = append(claims, Claim{Text: s.s, Page: page, Quote: q})
	}
	_ = doc
	return Explanation{Summary: ss[0].s, Claims: claims, Trusted: true}
}
