import { useEffect, useState } from 'react'

declare global {
  interface Window { go?: any }
}

type Tab = 'explain' | 'compare' | 'extract' | 'fix'

export default function ResearchPanel({ doc, page, selection }: { doc: string; page: number; selection?: string }) {
  const [tab, setTab] = useState<Tab>('explain')
  const [q, setQ] = useState('')
  const [fullText, setFullText] = useState('')
  const [out, setOut] = useState<any>(null)
  const [status, setStatus] = useState('')

  // Live selection from the viewer replaces the need to copy-paste.
  useEffect(() => {
    if (selection && !fullText) setFullText(selection)
  }, [selection]) // eslint-disable-line react-hooks/exhaustive-deps

  async function call(fn: () => Promise<any>) {
    setStatus('working…')
    try {
      const r = await fn()
      setOut(r)
      setStatus('done')
    } catch (e: any) {
      setStatus('failed: ' + e)
    }
  }

  function selectionText() {
    return (selection || window.getSelection()?.toString() || '').slice(0, 2000)
  }

  return (
    <div className="research">
      <div className="research-tabs">
        {(['explain', 'compare', 'extract', 'fix'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => { setTab(t); setOut(null) }}>{t}</button>
        ))}
      </div>

      {tab === 'explain' && (
        <div>
          <p className="hint">Select text in the PDF, paste page text below, ask. Every claim cites page+quote. No quote = no answer.</p>
          <input placeholder="question, e.g. what dataset?" value={q} onChange={(e) => setQ(e.target.value)} />
          <textarea placeholder="paste page/full text for grounding" value={fullText} onChange={(e) => setFullText(e.target.value)} rows={4} />
          <button className="primary" onClick={() => call(() => window.go.main.App.ExplainSelection(doc, page, selectionText(), q, fullText || selectionText()))}>
            Explain selection
          </button>
          {(selection && !fullText) && <div className="hint">Using live selection ({selection.length} chars). Edit above to pin it.</div>}
          {out && (
            <div className="result">
              <div><b>{out.trusted ? 'Grounded' : 'Untrusted'}:</b> {out.summary}</div>
              {(out.claims || []).map((c: any, i: number) => (
                <div key={i} className="claim">p.{c.page} — “{c.quote}”</div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'compare' && (
        <CompareTab onResult={(r) => { setOut(r); setStatus('done') }} />
      )}

      {tab === 'extract' && (
        <div>
          <p className="hint">Paste caption list source or page text. Finds Table/Figure captions, exports runnable skeletons.</p>
          <textarea placeholder="paste page text with Table 1 / Figure 2…" rows={4} id="extract-src" />
          <div className="row">
            <button onClick={() => {
              const el = document.getElementById('extract-src') as HTMLTextAreaElement
              call(() => window.go.main.App.FindCaptions(el.value))
            }}>Find captions</button>
          </div>
          {(Array.isArray(out) ? out : []).map((c: any, i: number) => (
            <div key={i} className="claim">
              [{c.kind}] {c.label} {c.title}
              <div className="row">
                {['pandas', 'tikz', 'matplotlib', 'csv'].map((k) => (
                  <button key={k} onClick={() => {
                    const el = document.getElementById('extract-src') as HTMLTextAreaElement
                    window.go.main.App.ExportCode(k, c.label, el.value).then((code: string) => {
                      navigator.clipboard?.writeText(code).catch(() => {})
                      setStatus(k + ' copied')
                    })
                  }}>{k}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'fix' && (
        <div>
          <p className="hint">Paste latexmk log. Diagnosis is heuristic + proved by recompile via AutoFix.</p>
          <textarea placeholder="paste ! Missing $ inserted … l.42" rows={5} id="latex-log" />
          <div className="row">
            <button onClick={() => {
              const el = document.getElementById('latex-log') as HTMLTextAreaElement
              call(() => window.go.main.App.DiagnoseLatex(el.value, ''))
            }}>Diagnose</button>
          </div>
          {out && (
            <div className="result">
              <div><b>{out.kind}</b> line {out.line}</div>
              <div>{out.message}</div>
              <div className="hint">{out.fix}</div>
            </div>
          )}
        </div>
      )}

      <div className="status">{status}</div>
      {tab === 'compare' && out && (
        <div className="result">
          <div className="hint">{(out.docs || []).join(' vs ')}</div>
          {(out.rows || []).map((r: any, i: number) => (
            <div key={i} className="claim"><b>{r.topic}</b> [{r.stance}] — {r.perDoc.join(' | ')}</div>
          ))}
        </div>
      )}
    </div>
  )
}

function CompareTab({ onResult }: { onResult: (r: any) => void }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  return (
    <div>
      <p className="hint">Paste two papers' method/result paragraphs. Detects agree/contrast/mixed per topic.</p>
      <textarea placeholder="paper A text" rows={3} value={a} onChange={(e) => setA(e.target.value)} />
      <textarea placeholder="paper B text" rows={3} value={b} onChange={(e) => setB(e.target.value)} />
      <button className="primary" onClick={() =>
        window.go.main.App.CompareDocs([{ name: 'A', text: a }, { name: 'B', text: b }]).then(onResult)
      }>Compare</button>
    </div>
  )
}
