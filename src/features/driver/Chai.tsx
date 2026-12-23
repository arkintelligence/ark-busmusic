import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Copy } from "../../catalog";
import { brand } from "../../shared/brand";

const explanation: Record<string, string> = {
  en: "This demo accepts no payments. Scan the code to visit ARK Intelligence.",
  bn: "এটি একটি ডেমো। কোনো পেমেন্ট নেওয়া হয় না। ARK Intelligence দেখতে কোড স্ক্যান করুন।",
  mr: "हा डेमो आहे. पैसे स्वीकारले जात नाहीत. ARK Intelligence पाहण्यासाठी कोड स्कॅन करा.",
};
export function Chai({ copy, close }: { copy: Copy; close: () => void }) {
  const [large, setLarge] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(brand.url);
      setCopied(true);
    } catch {
      setManual(true);
    }
  }
  const labels = copy.chai;
  return (
    <div className="support">
      <img className="support-cat" src="/media/chai-cat.gif" alt="" />
      <div className="support-card glass">
        <h2>{labels.title}</h2>
        <p>{explanation[copy.locale]}</p>
        <button
          className="qr"
          aria-label={large ? labels.shrink : labels.enlarge}
          aria-expanded={large}
          onClick={() => setLarge(!large)}
        >
          <QRCodeSVG value={brand.url} size={256} level="M" marginSize={2} />
        </button>
        <a href={brand.url} target="_blank" rel="noopener">
          {brand.name}
        </a>
        {manual ? (
          <input
            value={brand.url}
            className="copy-url"
            autoFocus
            onFocus={(e) => e.target.select()}
            readOnly
          />
        ) : (
          <button className="copy" onClick={copyLink}>
            {copied ? labels.copied : brand.domain}
          </button>
        )}
        <button className="dialog-dismiss" data-autofocus onClick={close}>
          {labels.later}
        </button>
      </div>
    </div>
  );
}
