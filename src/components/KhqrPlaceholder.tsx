import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatMoney } from '../lib/catalog';

interface KhqrPlaceholderProps {
  accountName: string;
  accountNumber: string;
  amount: number;
}

export function KhqrPlaceholder({ accountName, accountNumber, amount }: KhqrPlaceholderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber.replace(/\s+/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-[300px] mx-auto bg-white border border-[#E1E1DC] rounded-2xl overflow-hidden shadow-sm">
      {/* KHQR classic crimson top strip */}
      <div className="relative bg-[#E1232E] px-5 py-3.5 flex items-center justify-between text-white">
        <span className="font-display text-sm font-bold tracking-wider">KHQR</span>
        <span className="text-[11px] font-medium text-white/90">ABA · Placeholder</span>
        <div
          aria-hidden="true"
          className="absolute right-0 -bottom-2.5 w-5 h-5 bg-[#E1232E] rotate-45"
        />
      </div>

      <div className="px-5 pt-5 pb-4 border-b border-dashed border-[#D8D8D2]">
        <p className="text-xs font-medium text-[#5C5C57] tracking-wide truncate">
          {accountName || 'NO NAME SHOP'}
        </p>
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="font-mono text-2xl font-semibold text-[#111111] tabular-nums">
            {formatMoney(amount)}
          </span>
          <span className="text-xs font-medium text-[#5C5C57]">USD</span>
        </div>
      </div>

      {/* Crisp geometric SVG QR placeholder */}
      <div className="p-5 flex flex-col items-center">
        <div className="w-44 h-44 bg-white border border-[#E1E1DC] rounded-xl p-3 flex items-center justify-center relative">
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full text-[#111111]"
            role="img"
            aria-label="ABA KHQR payment code placeholder"
          >
            {/* Top-left finder */}
            <rect x="6" y="6" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="15" y="15" width="14" height="14" fill="currentColor" />
            {/* Top-right finder */}
            <rect x="82" y="6" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="91" y="15" width="14" height="14" fill="currentColor" />
            {/* Bottom-left finder */}
            <rect x="6" y="82" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="5" />
            <rect x="15" y="91" width="14" height="14" fill="currentColor" />
            {/* Stylized QR modules */}
            <rect x="46" y="8" width="6" height="6" fill="currentColor" />
            <rect x="58" y="8" width="6" height="6" fill="currentColor" />
            <rect x="70" y="14" width="6" height="6" fill="currentColor" />
            <rect x="46" y="20" width="12" height="6" fill="currentColor" />
            <rect x="64" y="26" width="6" height="12" fill="currentColor" />
            <rect x="46" y="32" width="6" height="6" fill="currentColor" />
            <rect x="8" y="46" width="6" height="12" fill="currentColor" />
            <rect x="20" y="46" width="12" height="6" fill="currentColor" />
            <rect x="14" y="64" width="6" height="12" fill="currentColor" />
            <rect x="26" y="58" width="6" height="6" fill="currentColor" />
            <rect x="38" y="46" width="6" height="6" fill="currentColor" />
            <rect x="38" y="70" width="6" height="6" fill="currentColor" />
            <rect x="82" y="46" width="6" height="6" fill="currentColor" />
            <rect x="94" y="46" width="12" height="6" fill="currentColor" />
            <rect x="108" y="58" width="6" height="12" fill="currentColor" />
            <rect x="82" y="64" width="12" height="6" fill="currentColor" />
            <rect x="94" y="76" width="6" height="6" fill="currentColor" />
            <rect x="46" y="82" width="6" height="12" fill="currentColor" />
            <rect x="58" y="88" width="6" height="6" fill="currentColor" />
            <rect x="70" y="82" width="12" height="6" fill="currentColor" />
            <rect x="52" y="100" width="12" height="6" fill="currentColor" />
            <rect x="70" y="94" width="6" height="12" fill="currentColor" />
            <rect x="88" y="94" width="12" height="6" fill="currentColor" />
            <rect x="106" y="88" width="6" height="18" fill="currentColor" />
            <rect x="88" y="106" width="6" height="6" fill="currentColor" />
            <rect x="100" y="106" width="6" height="6" fill="currentColor" />
            <rect x="46" y="108" width="6" height="6" fill="currentColor" />
            {/* Center USD mark */}
            <circle cx="60" cy="60" r="13" fill="#111111" />
            <text
              x="60"
              y="64"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              $
            </text>
          </svg>
        </div>

        <div className="w-full mt-4 pt-3 border-t border-[#EFEFEC] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] text-[#5C5C57]">ABA Account No.</p>
            <p className="font-mono text-sm font-semibold text-[#111111] tabular-nums truncate">
              {accountNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] bg-[#EFEFEC] hover:bg-[#E1E1DC] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#2B4BFF]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="text-[11px] text-[#5C5C57] text-center mt-2.5">
          Replace with your real ABA / KHQR scan image before taking live transfers.
        </p>
      </div>
    </div>
  );
}
