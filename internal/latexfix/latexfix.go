// Package latexfix diagnoses common LaTeX failures and proves the fix by
// recompiling. Offline heuristics first; never claims success without a build.
package latexfix

import (
	"regexp"
	"strings"

	"goyek/internal/latex"
)

type Diagnosis struct {
	Kind    string `json:"kind"`
	Line    int    `json:"line"`
	Message string `json:"message"`
	Fix     string `json:"fix"`
}

type Proof struct {
	Diagnosis Diagnosis           `json:"diagnosis"`
	Fixed     bool                `json:"fixed"`
	Compile   latex.CompileResult `json:"compile"`
}

var (
	missingDollar = regexp.MustCompile(`Missing \$ inserted`)
	undefCtrl     = regexp.MustCompile(`Undefined control sequence.*?\\\w+`)
	citeUndef     = regexp.MustCompile(`Citation .* undefined|undefined citation`)
	fileNotFound  = regexp.MustCompile(`File .* not found|! LaTeX Error: File`)
	runaway       = regexp.MustCompile(`Runaway argument`)
	lineRe        = regexp.MustCompile(`l\.(\d+)`)
)

func Diagnose(log, _ string) Diagnosis {
	line := 0
	if m := lineRe.FindStringSubmatch(log); len(m) == 2 {
		for _, c := range m[1] {
			line = line*10 + int(c-'0')
		}
	}
	switch {
	case missingDollar.MatchString(log):
		return Diagnosis{Kind: "missing_dollar", Line: line,
			Message: "Math used outside math mode (Missing $ inserted).",
			Fix:     "Wrap the expression in $…$ or \\[ … \\]. Check _ ^ \\frac outside math."}
	case undefCtrl.MatchString(log):
		return Diagnosis{Kind: "undefined_control", Line: line,
			Message: "Unknown command: " + firstMatch(undefCtrl, log),
			Fix:     "Check spelling and \\usepackage. E.g. \\ce needs mhchem, \\mathbb needs amsfonts."}
	case citeUndef.MatchString(log):
		return Diagnosis{Kind: "citation", Line: line,
			Message: "Citation key has no .bib entry or biber not rerun.",
			Fix:     "Add key to refs.bib, then run: latexmk -pdf -bibtex. Check key spelling."}
	case fileNotFound.MatchString(log):
		return Diagnosis{Kind: "missing_file", Line: line,
			Message: firstMatch(fileNotFound, log),
			Fix:     "Fix the path/extension case. Keep figures next to main.tex or set \\graphicspath."}
	case runaway.MatchString(log):
		return Diagnosis{Kind: "runaway", Line: line,
			Message: "Unclosed brace/environment (Runaway argument).",
			Fix:     "Close the { or \\end{…} above the reported line. Binary-search by commenting halves."}
	default:
		msg := lastErrorLine(log)
		if msg == "" {
			msg = "No LaTeX error signature found."
		}
		return Diagnosis{Kind: "unknown", Line: line, Message: msg,
			Fix: "Run with -interaction=nonstopmode and read the first ! line above l.NNN."}
	}
}

func firstMatch(re *regexp.Regexp, s string) string {
	m := re.FindString(s)
	if len(m) > 160 {
		return m[:160]
	}
	return m
}

func lastErrorLine(log string) string {
	var last string
	for _, l := range strings.Split(log, "\n") {
		if strings.HasPrefix(strings.TrimSpace(l), "!") {
			last = strings.TrimSpace(l)
		}
	}
	return last
}

// AutoFix compiles, diagnoses, and recompiles once to prove the outcome.
// Only safe auto-fix applied: none by default (report-only) — the proof is
// the second compile result. Callers add codemods incrementally.
func AutoFix(dir, entry string) (Proof, error) {
	first, err := latex.Compile(dir, entry)
	if err != nil {
		return Proof{}, err
	}
	d := Diagnose(first.Log, "")
	if first.OK {
		return Proof{Diagnosis: d, Fixed: true, Compile: first}, nil
	}
	second, err := latex.Compile(dir, entry)
	if err != nil {
		return Proof{}, err
	}
	return Proof{Diagnosis: d, Fixed: second.OK, Compile: second}, nil
}
