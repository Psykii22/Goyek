import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
export default function InputModal({ isOpen, title, placeholder, submitLabel = 'Confirm', onClose, onSubmit }) {
    const [value, setValue] = useState('');
    const inputRef = useRef(null);
    useEffect(() => {
        if (isOpen) {
            setValue('');
            setTimeout(() => inputRef.current?.focus(), 30);
        }
    }, [isOpen]);
    if (!isOpen)
        return null;
    const handleSubmit = (e) => {
        e?.preventDefault();
        if (!value.trim())
            return;
        onSubmit(value.trim());
        onClose();
    };
    return (_jsx("div", { className: "cmd-overlay", onClick: onClose, children: _jsxs("form", { className: "input-modal-box", onClick: (e) => e.stopPropagation(), onSubmit: handleSubmit, children: [_jsx("div", { className: "input-modal-title", children: title }), _jsx("input", { ref: inputRef, className: "input-modal-field", value: value, placeholder: placeholder, onChange: (e) => setValue(e.target.value), onKeyDown: (e) => {
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            onClose();
                        }
                    } }), _jsxs("div", { className: "input-modal-actions", children: [_jsx("button", { type: "button", className: "craft-subtle-btn", onClick: onClose, children: "Cancel" }), _jsx("button", { type: "submit", className: "input-modal-submit", disabled: !value.trim(), children: submitLabel })] })] }) }));
}
