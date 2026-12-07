import { useMemo, useRef } from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { Party, SaleInvoice, ShowroomProfile } from '../../types/erp';
import { buildSaleInvoicePrintHtml, triggerFileDownload } from '../../utils/accounting';

interface SaleInvoicePrintModalProps {
  invoice: SaleInvoice | null;
  party: Party | undefined;
  paidAmount: number;
  profile: ShowroomProfile;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function SaleInvoicePrintModal({
  invoice,
  party,
  paidAmount,
  profile,
  onClose,
  onToast,
}: SaleInvoicePrintModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const htmlDoc = useMemo(() => {
    if (!invoice) return '';
    return buildSaleInvoicePrintHtml(invoice, party, paidAmount, profile);
  }, [invoice, party, paidAmount, profile]);

  if (!invoice) return null;

  const handlePrint = () => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.focus();
        win.print();
        onToast('Opened print dialog for Tax Invoice');
        return;
      }
    } catch {
      // Fall through to HTML download if sandbox blocks iframe print
    }
    handleDownloadHtml();
  };

  const handleDownloadHtml = () => {
    const safeName = `${invoice.invoiceNo}-${invoice.partyName}`
      .replace(/[^a-z0-9-_]+/gi, '-')
      .toLowerCase();
    triggerFileDownload(htmlDoc, `${safeName}.html`, 'text/html;charset=utf-8');
    onToast('Downloaded printable A4 invoice (.html) — open in browser to save PDF');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sale Invoice Preview"
      className="no-print fixed inset-0 z-70 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
    >
      <div className="bg-white border border-[#dfe6ec] rounded-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-4 py-3 bg-[#093d50] text-white border-b-2 border-[#c69c3e] flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-extrabold text-[#f4d384]">
              Tax / Sale Invoice · {invoice.invoiceNo}
            </h2>
            <p className="text-xs text-slate-200">{invoice.partyName}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c69c3e] text-[#093d50] text-xs font-extrabold hover:brightness-105 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-bold hover:bg-white/25 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download A4 (.html)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <iframe
          ref={iframeRef}
          title={`Invoice ${invoice.invoiceNo}`}
          srcDoc={htmlDoc}
          className="flex-1 w-full bg-slate-100 border-0"
        />
      </div>
    </div>
  );
}
