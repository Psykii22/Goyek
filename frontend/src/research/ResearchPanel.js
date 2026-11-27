import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
export default function ResearchPanel({ doc, page, selection }) {
    const [tab, setTab] = useState('explain');
    const [q, setQ] = useState('');
    const [fullText, setFullText] = useState('');
    const [out, setOut] = useState(null);
    const [status, setStatus] = useState('');
    // Live selection from the viewer replaces the need to copy-paste.
    useEffect(() => {
        if (selection && !fullText)
            setFullText(selection);
    }, [selection]); // eslint-disable-line react-hooks/exhaustive-deps
    async function call(fn) {
        setStatus('working…');
        try {
            const r = await fn();
            setOut(r);
            setStatus('done');
        }
        catch (e) {
            setStatus('failed: ' + e);
        }
    }
    function selectionText() {
        return (selection || window.getSelection()?.toString() || '').slice(0, 2000);
    }
    return (_jsxs("div", { className: "research", children: [_jsx("div", { className: "research-tabs", children: ['explain', 'compare', 'extract', 'fix'].map((t) => (_jsx("button", { className: tab === t ? 'active' : '', onClick: () => { setTab(t); setOut(null); }, children: t }, t))) }), tab === 'explain' && (_jsxs("div", { children: [_jsx("p", { className: "hint", children: "Select text in the PDF, paste page text below, ask. Every claim cites page+quote. No quote = no answer." }), _jsx("input", { placeholder: "question, e.g. what dataset?", value: q, onChange: (e) => setQ(e.target.value) }), _jsx("textarea", { placeholder: "paste page/full text for grounding", value: fullText, onChange: (e) => setFullText(e.target.value), rows: 4 }), _jsx("button", { className: "primary", onClick: () => call(() => window.go.main.App.ExplainSelection(doc, page, selectionText(), q, fullText || selectionText())), children: "Explain selection" }), (selection && !fullText) && _jsxs("div", { className: "hint", children: ["Using live selection (", selection.length, " chars). Edit above to pin it."] }), out && (_jsxs("div", { className: "result", children: [_jsxs("div", { children: [_jsxs("b", { children: [out.trusted ? 'Grounded' : 'Untrusted', ":"] }), " ", out.summary] }), (out.claims || []).map((c, i) => (_jsxs("div", { className: "claim", children: ["p.", c.page, " \u2014 \u201C", c.quote, "\u201D"] }, i)))] }))] })), tab === 'compare' && (_jsx(CompareTab, { onResult: (r) => { setOut(r); setStatus('done'); } })), tab === 'extract' && (_jsxs("div", { children: [_jsx("p", { className: "hint", children: "Paste caption list source or page text. Finds Table/Figure captions, exports runnable skeletons." }), _jsx("textarea", { placeholder: "paste page text with Table 1 / Figure 2\u2026", rows: 4, id: "extract-src" }), _jsx("div", { className: "row", children: _jsx("button", { onClick: () => {
                                const el = document.getElementById('extract-src');
                                call(() => window.go.main.App.FindCaptions(el.value));
                            }, children: "Find captions" }) }), (Array.isArray(out) ? out : []).map((c, i) => (_jsxs("div", { className: "claim", children: ["[", c.kind, "] ", c.label, " ", c.title, _jsx("div", { className: "row", children: ['pandas', 'tikz', 'matplotlib', 'csv'].map((k) => (_jsx("button", { onClick: () => {
                                        const el = document.getElementById('extract-src');
                                        window.go.main.App.ExportCode(k, c.label, el.value).then((code) => {
                                            navigator.clipboard?.writeText(code).catch(() => { });
                                            setStatus(k + ' copied');
                                        });
                                    }, children: k }, k))) })] }, i)))] })), tab === 'fix' && (_jsxs("div", { children: [_jsx("p", { className: "hint", children: "Paste latexmk log. Diagnosis is heuristic + proved by recompile via AutoFix." }), _jsx("textarea", { placeholder: "paste ! Missing $ inserted \u2026 l.42", rows: 5, id: "latex-log" }), _jsx("div", { className: "row", children: _jsx("button", { onClick: () => {
                                const el = document.getElementById('latex-log');
                                call(() => window.go.main.App.DiagnoseLatex(el.value, ''));
                            }, children: "Diagnose" }) }), out && (_jsxs("div", { className: "result", children: [_jsxs("div", { children: [_jsx("b", { children: out.kind }), " line ", out.line] }), _jsx("div", { children: out.message }), _jsx("div", { className: "hint", children: out.fix })] }))] })), _jsx("div", { className: "status", children: status }), tab === 'compare' && out && (_jsxs("div", { className: "result", children: [_jsx("div", { className: "hint", children: (out.docs || []).join(' vs ') }), (out.rows || []).map((r, i) => (_jsxs("div", { className: "claim", children: [_jsx("b", { children: r.topic }), " [", r.stance, "] \u2014 ", r.perDoc.join(' | ')] }, i)))] }))] }));
}
function CompareTab({ onResult }) {
    const [a, setA] = useState('');
    const [b, setB] = useState('');
    return (_jsxs("div", { children: [_jsx("p", { className: "hint", children: "Paste two papers' method/result paragraphs. Detects agree/contrast/mixed per topic." }), _jsx("textarea", { placeholder: "paper A text", rows: 3, value: a, onChange: (e) => setA(e.target.value) }), _jsx("textarea", { placeholder: "paper B text", rows: 3, value: b, onChange: (e) => setB(e.target.value) }), _jsx("button", { className: "primary", onClick: () => window.go.main.App.CompareDocs([{ name: 'A', text: a }, { name: 'B', text: b }]).then(onResult), children: "Compare" })] }));
}
