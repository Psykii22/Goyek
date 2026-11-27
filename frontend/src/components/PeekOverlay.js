import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
export default function PeekOverlay({ fileData, page, nightMode, onClose }) {
    const canvasRef = useRef(null);
    const [pos, setPos] = useState(() => ({
        x: Math.max(20, window.innerWidth - 296),
        y: Math.max(60, window.innerHeight - 390)
    }));
    const dragRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    useEffect(() => {
        const onMove = (e) => {
            if (!dragRef.current)
                return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            setPos({
                x: Math.max(8, Math.min(window.innerWidth - 268, dragRef.current.origX + dx)),
                y: Math.max(8, Math.min(window.innerHeight - 80, dragRef.current.origY + dy))
            });
        };
        const onUp = () => {
            if (dragRef.current) {
                dragRef.current = null;
                setDragging(false);
            }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
    }, []);
    useEffect(() => {
        if (!fileData || !canvasRef.current)
            return;
        let cancelled = false;
        pdfjsLib.getDocument({ data: fileData.slice(0) }).promise.then(async (doc) => {
            if (cancelled || !canvasRef.current)
                return;
            const targetPage = Math.max(1, Math.min(page, doc.numPages));
            const pg = await doc.getPage(targetPage);
            const baseVp = pg.getViewport({ scale: 1 });
            const scale = 240 / baseVp.width;
            const vp = pg.getViewport({ scale });
            const dpr = window.devicePixelRatio || 1;
            const canvas = canvasRef.current;
            canvas.width = Math.floor(vp.width * dpr);
            canvas.height = Math.floor(vp.height * dpr);
            canvas.style.width = `${Math.floor(vp.width)}px`;
            canvas.style.height = `${Math.floor(vp.height)}px`;
            const ctx = canvas.getContext('2d');
            if (!ctx)
                return;
            await pg.render({
                canvasContext: ctx,
                viewport: vp,
                transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
            }).promise;
        }).catch(() => { });
        return () => { cancelled = true; };
    }, [fileData, page]);
    if (!fileData)
        return null;
    return (_jsxs("div", { className: "peek-window", style: { left: pos.x, top: pos.y }, children: [_jsxs("div", { className: `peek-header ${dragging ? 'dragging' : ''}`, onMouseDown: (e) => {
                    if (e.target.closest('button'))
                        return;
                    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
                    setDragging(true);
                }, title: "Drag to move", children: [_jsxs("span", { className: "peek-title", children: ["Page ", page] }), _jsx("div", { className: "peek-actions", children: _jsx("button", { className: "peek-close", onClick: onClose, title: "Close", children: "\u00D7" }) })] }), _jsx("div", { className: `peek-body ${nightMode ? 'night-mode' : ''}`, children: _jsx("canvas", { ref: canvasRef }) })] }));
}
