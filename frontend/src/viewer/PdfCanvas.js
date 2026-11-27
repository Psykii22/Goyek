import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
// Vite: use the bundled worker
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
export default function PdfCanvas({ fileData, docPath, zoom, page, setPage, search, onSelect, onInverse }) {
    const containerRef = useRef(null);
    const [doc, setDoc] = useState(null);
    const [numPages, setNumPages] = useState(0);
    const [popup, setPopup] = useState(null);
    const [highlights, setHighlights] = useState([]);
    const [noText, setNoText] = useState(false);
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    async function buildTextLayer(textDiv, tc, vp) {
        // 1) Official pdf.js renderer
        try {
            const task = pdfjsLib.renderTextLayer?.({ container: textDiv, viewport: vp, textContent: tc });
            if (task?.promise) {
                await task.promise;
                if (textDiv.querySelector('span'))
                    return true;
            }
            else if (textDiv.querySelector('span')) {
                return true;
            }
        }
        catch { }
        // 2) Manual fallback: position one span per text item. Always works
        //    when the PDF has extractable text, no pdf.js CSS needed.
        try {
            textDiv.innerHTML = '';
            const Util = pdfjsLib.Util;
            for (const item of tc.items) {
                if (!item?.str || !item.str.trim())
                    continue;
                const tx = Util.transform(vp.transform, item.transform);
                const fontH = Math.max(4, Math.hypot(tx[2], tx[3]));
                const s = document.createElement('span');
                s.textContent = item.str + ' ';
                s.style.left = `${tx[4]}px`;
                s.style.top = `${tx[5] - fontH}px`;
                s.style.fontSize = `${fontH}px`;
                s.style.fontFamily = 'sans-serif';
                textDiv.appendChild(s);
            }
            return textDiv.querySelector('span') != null;
        }
        catch {
            return false;
        }
    }
    useEffect(() => {
        if (!fileData)
            return;
        let cancelled = false;
        pdfjsLib.getDocument({ data: fileData.slice(0) }).promise.then(async (d) => {
            if (cancelled)
                return;
            setDoc(d);
            setNumPages(d.numPages);
        });
        return () => { cancelled = true; };
    }, [fileData]);
    // Load persisted highlights for this doc
    useEffect(() => {
        if (!docPath || !window.go)
            return;
        window.go.main.App.ListHighlights(docPath)
            .then((hs) => {
            if (Array.isArray(hs))
                setHighlights(hs.filter((h) => h.text).map((h) => ({ page: h.page, text: h.text, rects: [] })));
        })
            .catch(() => { });
    }, [docPath]);
    useEffect(() => {
        if (!doc || !containerRef.current)
            return;
        const el = containerRef.current;
        el.innerHTML = '';
        setPopup(null);
        setNoText(false);
        let cancelled = false;
        let pagesWithText = 0;
        (async () => {
            for (let p = 1; p <= doc.numPages; p++) {
                if (cancelled)
                    break;
                const pg = await doc.getPage(p);
                const vp = pg.getViewport({ scale: zoom });
                const pixelRatio = window.devicePixelRatio || 1;
                const wrap = document.createElement('div');
                wrap.className = 'page-wrap';
                wrap.dataset.page = String(p);
                wrap.style.width = `${Math.floor(vp.width)}px`;
                wrap.style.height = `${Math.floor(vp.height)}px`;
                const canvas = document.createElement('canvas');
                canvas.width = Math.floor(vp.width * pixelRatio);
                canvas.height = Math.floor(vp.height * pixelRatio);
                canvas.style.width = `${Math.floor(vp.width)}px`;
                canvas.style.height = `${Math.floor(vp.height)}px`;
                wrap.appendChild(canvas);
                const ctx = canvas.getContext('2d');
                const textDiv = document.createElement('div');
                textDiv.className = 'textLayer';
                textDiv.style.width = `${Math.floor(vp.width)}px`;
                textDiv.style.height = `${Math.floor(vp.height)}px`;
                wrap.appendChild(textDiv);
                el.appendChild(wrap);
                const transform = pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : null;
                await pg.render({ canvasContext: ctx, viewport: vp, transform: transform }).promise;
                const tc = await pg.getTextContent().catch(() => null);
                let hasText = false;
                if (tc)
                    hasText = await buildTextLayer(textDiv, tc, vp);
                if (hasText)
                    pagesWithText++;
                if (search && tc) {
                    try {
                        const spans = textDiv.querySelectorAll('span');
                        const q = search.toLowerCase();
                        spans.forEach((s) => {
                            if ((s.textContent || '').toLowerCase().includes(q))
                                s.classList.add('search-hit');
                        });
                        const str = tc.items.map((i) => i.str).join(' ');
                        if (str.toLowerCase().includes(q))
                            canvas.classList.add('page-match');
                    }
                    catch { }
                }
            }
            if (!cancelled && doc.numPages > 0 && pagesWithText === 0)
                setNoText(true);
            // Re-apply text highlights (rect overlays)
            paintHighlights(el);
        })();
        const onScroll = () => {
            const kids = [...el.querySelectorAll('.page-wrap')];
            if (kids.length === 0)
                return;
            const scrollerRect = scroller?.getBoundingClientRect();
            const anchorY = (scrollerRect?.top ?? 0) + 100;
            let best = 1;
            let bestTop = Infinity;
            for (const c of kids) {
                const r = c.getBoundingClientRect();
                const top = Math.abs(r.top - anchorY);
                if (top < bestTop) {
                    bestTop = top;
                    best = Number(c.dataset.page) || 1;
                }
            }
            if (best !== pageRef.current) {
                fromScrollRef.current = true;
                setPage(best);
            }
        };
        const scroller = el.closest('.viewer') || el.parentElement?.parentElement || el.parentElement;
        scroller?.addEventListener('scroll', onScroll, { passive: true });
        return () => { cancelled = true; scroller?.removeEventListener('scroll', onScroll); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [doc, zoom, search]);
    function paintHighlights(root) {
        root.querySelectorAll('.hl-overlay').forEach((n) => n.remove());
        for (const h of highlightsRef.current) {
            const wrap = root.querySelector(`.page-wrap[data-page="${h.page}"]`);
            if (!wrap)
                continue;
            for (const r of h.rects) {
                const d = document.createElement('div');
                d.className = 'hl-overlay';
                d.style.left = `${r.l}px`;
                d.style.top = `${r.t}px`;
                d.style.width = `${r.w}px`;
                d.style.height = `${r.h}px`;
                wrap.appendChild(d);
            }
        }
    }
    const highlightsRef = useRef(highlights);
    highlightsRef.current = highlights;
    useEffect(() => {
        if (containerRef.current)
            paintHighlights(containerRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [highlights]);
    const pageRef = useRef(page);
    pageRef.current = page;
    const fromScrollRef = useRef(false);
    // Jump when page changes via sidebar/command palette/input (not when user is scrolling)
    useEffect(() => {
        if (fromScrollRef.current) {
            fromScrollRef.current = false;
            return;
        }
        const c = containerRef.current?.querySelector(`.page-wrap[data-page="${page}"]`);
        c?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [page]);
    function handleMouseUp(e) {
        const sel = window.getSelection();
        const text = (sel?.toString() || '').trim();
        if (!text) {
            setPopup(null);
            return;
        }
        // Find page-wrap ancestor of anchor
        let pageNum = 1;
        try {
            const node = sel?.anchorNode;
            const pe = (node instanceof Element
                ? node.closest('.page-wrap')
                : node?.parentElement?.closest?.('.page-wrap'));
            if (pe?.dataset?.page)
                pageNum = Number(pe.dataset.page);
        }
        catch { }
        const scroller = containerRef.current?.parentElement;
        const sr = scroller?.getBoundingClientRect();
        setPopup({
            x: e.clientX - (sr?.left ?? 0) + (scroller?.scrollLeft ?? 0),
            y: e.clientY - (sr?.top ?? 0) + (scroller?.scrollTop ?? 0),
            text: text.length > 2000 ? text.slice(0, 2000) : text,
            page: pageNum,
        });
        onSelectRef.current?.(text, pageNum);
    }
    function handleDoubleClick(e) {
        // Inverse search: pdf coords in points (1/72in)
        const target = e.target.closest?.('.page-wrap');
        if (!target)
            return;
        const p = Number(target.dataset.page || 1);
        const r = target.getBoundingClientRect();
        const cssW = r.width, cssH = r.height;
        // PDF points ≈ css px / zoom * (72/96)? pdf.js viewport already in CSS px at scale=zoom.
        // Invert: divide by zoom to get base-points approximation for synctex.
        const x = ((e.clientX - r.left) / (cssW || 1)) * (cssW / zoom);
        const y = ((e.clientY - r.top) / (cssH || 1)) * (cssH / zoom);
        onInverse?.(p, Math.round(x), Math.round(y));
    }
    function copySel() {
        if (popup)
            navigator.clipboard?.writeText(popup.text).catch(() => { });
        setPopup(null);
    }
    function highlightSel() {
        if (!popup || !containerRef.current)
            return;
        const sel = window.getSelection();
        const rects = [];
        try {
            const rangeRects = sel?.getRangeAt(0).getClientRects();
            const root = containerRef.current;
            if (rangeRects) {
                for (const cr of Array.from(rangeRects)) {
                    const wrap = sel?.anchorNode;
                    void wrap;
                    // Map client rect to scroller-relative overlay on the right page wrap
                    const wraps = [...root.querySelectorAll('.page-wrap')];
                    for (const w of wraps) {
                        if (Number(w.dataset.page) !== popup.page)
                            continue;
                        const wr = w.getBoundingClientRect();
                        if (cr.bottom < wr.top || cr.top > wr.bottom)
                            continue;
                        rects.push({
                            l: Math.max(0, cr.left - wr.left),
                            t: Math.max(0, cr.top - wr.top),
                            w: Math.min(cr.width, wr.width),
                            h: cr.height,
                        });
                    }
                }
            }
        }
        catch { }
        const hl = { page: popup.page, text: popup.text, rects };
        setHighlights((h) => [...h, hl]);
        try {
            ;
            window.go?.main?.App?.AddHighlight({
                doc: docPath, page: popup.page, x0: 0, y0: 0, x1: 0, y1: 0,
                text: popup.text.slice(0, 2000), color: 'yellow',
            })?.catch?.(() => { });
        }
        catch { }
        window.getSelection()?.removeAllRanges();
        setPopup(null);
    }
    if (!fileData)
        return _jsxs("div", { style: { color: '#6b7689', marginTop: 60, fontFamily: '"JetBrains Mono", monospace', fontSize: 13, textAlign: 'center' }, children: ["No PDF open.", _jsx("br", {}), _jsx("span", { style: { opacity: 0.7 }, children: "Press Open or : \u2192 open_document" })] });
    return (_jsxs("div", { style: { width: '100%', display: 'flex', justifyContent: 'center', position: 'relative' }, children: [_jsx("div", { ref: containerRef, className: "pdf-pages", style: { display: 'flex', flexDirection: 'column', gap: 16, userSelect: 'text' }, onMouseUp: handleMouseUp, onDoubleClick: handleDoubleClick }), popup && (_jsxs("div", { className: "sel-popup", style: { left: Math.min(popup.x, 600), top: popup.y }, children: [_jsxs("span", { className: "sel-meta", children: ["p.", popup.page, " \u00B7 ", popup.text.length, " chars"] }), _jsx("button", { onClick: copySel, children: "Copy" }), _jsx("button", { onClick: highlightSel, children: "Highlight" }), _jsx("button", { onClick: () => setPopup(null), children: "\u00D7" })] })), noText && (_jsx("div", { className: "notext-banner", children: "This PDF has no extractable text (scanned images?). Selection unavailable \u2014 OCR is on the roadmap." }))] }));
}
