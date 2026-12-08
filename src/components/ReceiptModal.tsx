import { useEffect, useState } from 'react';
import { X, Printer, Download } from 'lucide-react';
import { apiRequest, formatBDT } from '../lib/api';

interface ReceiptData {
  receiptNumber: string;
  amount: number;
  method: string;
  status: string;
  transactionId: string;
  paidAt: string;
  paymentType: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseTitle: string;
  totalFee: number;
  totalPaid: number;
  remainingBalance: number;
  instituteName: string;
  instituteAddress: string;
  institutePhone: string;
}

export function ReceiptModal({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ receipt: ReceiptData }>(`/api/payments/${paymentId}/receipt`)
      .then((d) => setReceipt(d.receipt))
      .catch((e) => setError(e.message || 'Unable to load receipt.'));
  }, [paymentId]);

  function handleDownloadHtml() {
    if (!receipt) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${receipt.receiptNumber}</title><style>body{font-family:sans-serif;max-width:680px;margin:40px auto;color:#0f172a;padding:24px;border:1px solid #cbd5e1}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{padding:10px;border-bottom:1px solid #e2e8f0;text-align:left}h1{margin:0 0 4px;font-size:20px}</style></head><body><h1>${receipt.instituteName}</h1><div>${receipt.instituteAddress} | ${receipt.institutePhone}</div><hr/><h2>Official Payment Receipt: ${receipt.receiptNumber}</h2><table><tr><th>Student</th><td>${receipt.studentName} (${receipt.studentEmail})</td></tr><tr><th>Phone</th><td>${receipt.studentPhone}</td></tr><tr><th>Course</th><td>${receipt.courseTitle}</td></tr><tr><th>Payment Method</th><td>${receipt.method.toUpperCase()}</td></tr><tr><th>Transaction ID</th><td>${receipt.transactionId}</td></tr><tr><th>Status</th><td>${receipt.status.toUpperCase()}</td></tr><tr><th>Amount Paid</th><td><strong>BDT ${receipt.amount.toLocaleString()}</strong></td></tr><tr><th>Total Paid / Course Fee</th><td>BDT ${receipt.totalPaid.toLocaleString()} / BDT ${receipt.totalFee.toLocaleString()}</td></tr><tr><th>Remaining Balance</th><td>BDT ${receipt.remainingBalance.toLocaleString()}</td></tr><tr><th>Date</th><td>${new Date(receipt.paidAt).toLocaleString()}</td></tr></table></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-xl w-full p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">Payment Receipt</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        {!receipt && !error && <p className="text-sm text-slate-500">Loading receipt details...</p>}

        {receipt && (
          <div className="space-y-4 text-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-display font-bold text-slate-900 dark:text-white">{receipt.instituteName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{receipt.instituteAddress}</p>
              </div>
              <div className="text-right font-mono text-xs">
                <p className="font-semibold text-slate-900 dark:text-white">{receipt.receiptNumber}</p>
                <p className="text-slate-500">{new Date(receipt.paidAt).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 dark:border-slate-800 py-3 space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Student</span><span className="font-medium">{receipt.studentName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Course</span><span className="font-medium">{receipt.courseTitle}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Method</span><span className="uppercase font-mono text-xs">{receipt.method}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Transaction ID</span><span className="font-mono text-xs">{receipt.transactionId}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="uppercase font-medium">{receipt.status.replace('_', ' ')}</span></div>
            </div>

            <div className="space-y-1.5 font-mono tabular-nums">
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white">
                <span>Amount</span>
                <span>{formatBDT(receipt.amount)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Total Paid / Course Fee</span>
                <span>{formatBDT(receipt.totalPaid)} / {formatBDT(receipt.totalFee)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Remaining Balance</span>
                <span>{formatBDT(receipt.remainingBalance)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-900 text-white dark:bg-blue-600 hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download Receipt</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
