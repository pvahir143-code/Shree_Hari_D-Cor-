import { useEffect, useRef, useState } from 'react';
import { Check, Copy, MessageSquareText, RotateCcw, X } from 'lucide-react';

interface WhatsAppModalProps {
  open: boolean;
  initialText: string;
  onClose: () => void;
  onCopyText: (text: string) => Promise<boolean>;
}

export function WhatsAppModal({
  open,
  initialText,
  onClose,
  onCopyText,
}: WhatsAppModalProps) {
  const [text, setText] = useState(initialText);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setText(initialText);
      setCopied(false);
    }
  }, [open, initialText]);

  if (!open) return null;

  const handleCopy = async () => {
    const ok = await onCopyText(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-60 bg-[#093d50]/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border-t-4 border-t-[#15803d] max-w-2xl w-full p-5 shadow-2xl space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#dfe6ec]">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-5 h-5 text-[#15803d]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#093d50]">
                Editable WhatsApp Quotation Summary
              </h3>
              <p className="text-xs text-slate-500">
                Edit, add, or remove any lines directly before copying to WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          rows={15}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full p-3 text-xs font-mono leading-relaxed bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#15803d] focus:bg-white"
        />

        <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setText(initialText)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Generated Text
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Message'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
