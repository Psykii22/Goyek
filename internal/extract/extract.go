// Package extract turns captions into reusable code skeletons.
package extract

import (
	"fmt"
	"regexp"
	"strings"
)

type Caption struct {
	Kind  string `json:"kind"` // table | figure
	Label string `json:"label"`
	Title string `json:"title"`
}

var capRe = regexp.MustCompile(`(?im)\b((?:table|figure|fig\.)\s*\d+[.:]?\s*)([^\n]{0,140})`)

func FindCaptions(text string) []Caption {
	ms := capRe.FindAllStringSubmatch(text, 20)
	var out []Caption
	for _, m := range ms {
		head := strings.ToLower(m[1])
		kind := "figure"
		if strings.Contains(head, "table") {
			kind = "table"
		}
		label := strings.TrimSpace(m[1])
		out = append(out, Caption{Kind: kind, Label: label, Title: strings.TrimSpace(m[2])})
	}
	return out
}

func slug(s string) string {
	s = strings.ToLower(s)
	var b strings.Builder
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
		default:
			b.WriteRune('_')
		}
	}
	o := strings.Trim(b.String(), "_")
	if o == "" {
		o = "item"
	}
	return o
}

// ExportCode generates a starter snippet. rawText is the pasted table body.
func ExportCode(kind, label, rawText string) string {
	name := slug(label)
	switch kind {
	case "pandas":
		return fmt.Sprintf(`import pandas as pd
from io import StringIO

# pasted from %s — replace sep/decimal as needed
raw = """%s"""
df = pd.read_csv(StringIO(raw), sep=r"\s{2,}|\t", engine="python")
print(df.head())
`, label, firstLines(rawText, 12))
	case "csv":
		return rawText
	case "tikz":
		return fmt.Sprintf(`%% %s — bar-chart starter, fill in your numbers
\begin{tikzpicture}
\begin{axis}[ybar, xtick=data, symbolic x coords={A,B,C}, ylabel={score}]
\addplot coordinates {(A,0.80) (B,0.85) (C,0.90)};
\end{axis}
\end{tikzpicture}
`, label)
	case "matplotlib":
		return fmt.Sprintf(`import matplotlib.pyplot as plt

# %s — replace with real values
xs = ["A", "B", "C"]
ys = [0.80, 0.85, 0.90]
plt.bar(xs, ys)
plt.ylabel("score")
plt.title(%q)
plt.savefig("%s.png", dpi=200)
`, label, label, name)
	default:
		return rawText
	}
}

func firstLines(s string, n int) string {
	ls := strings.Split(s, "\n")
	if len(ls) > n {
		ls = ls[:n]
	}
	return strings.Join(ls, "\n")
}
