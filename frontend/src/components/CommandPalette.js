import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
export default function CommandPalette({ isOpen, onClose, commands }) {
    const [search, setSearch] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef(null);
    useEffect(() => {
        if (isOpen) {
            setSearch('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);
    if (!isOpen)
        return null;
    const filtered = commands.filter((c) => c.label.toLowerCase().includes(search.toLowerCase()) ||
        c.id.toLowerCase().includes(search.toLowerCase()));
    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            onClose();
            e.preventDefault();
        }
        else if (e.key === 'ArrowDown') {
            setSelectedIndex((s) => (s + 1) % filtered.length);
            e.preventDefault();
        }
        else if (e.key === 'ArrowUp') {
            setSelectedIndex((s) => (s - 1 + filtered.length) % filtered.length);
            e.preventDefault();
        }
        else if (e.key === 'Enter') {
            if (filtered[selectedIndex]) {
                filtered[selectedIndex].action();
                onClose();
            }
            e.preventDefault();
        }
    };
    return (_jsx("div", { className: "cmd-overlay", onClick: onClose, children: _jsxs("div", { className: "cmd-box", onClick: (e) => e.stopPropagation(), children: [_jsx("input", { ref: inputRef, value: search, placeholder: "Type a command\u2026  (open, split, night, pin, :q)", onChange: (e) => {
                        setSearch(e.target.value);
                        setSelectedIndex(0);
                    }, onKeyDown: handleKeyDown }), _jsxs("div", { className: "cmd-list", children: [filtered.map((cmd, i) => (_jsxs("div", { onClick: () => {
                                cmd.action();
                                onClose();
                            }, className: 'cmd-item' + (i === selectedIndex ? ' active' : ''), onMouseEnter: () => setSelectedIndex(i), children: [_jsxs("span", { children: [cmd.label, " ", _jsxs("span", { style: { opacity: 0.5 }, children: ["\u00B7 ", cmd.id] })] }), _jsx("span", { className: "sc", children: cmd.shortcut || '' })] }, cmd.id))), filtered.length === 0 && (_jsxs("div", { className: "cmd-item", children: [_jsx("span", { children: "No matches" }), _jsx("span", { className: "sc", children: "esc" })] }))] })] }) }));
}
