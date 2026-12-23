import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Copy } from "../../catalog";
import { brand } from "../../shared/brand";
import { Contact } from "../../shared/Contact";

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
        <h2>{brand.name}</h2>
        <p>{labels.title}</p>
        <button
          className="qr"
          aria-label={large ? labels.shrink : labels.enlarge}
          aria-expanded={large}
          onClick={() => setLarge(!large)}
        >
          <QRCodeSVG value={brand.url} size={256} level="M" marginSize={2} />
        </button>
        <Contact />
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
            {copied ? labels.copied : labels.copy}
          </button>
        )}
        <button className="dialog-dismiss" data-autofocus onClick={close}>
          {labels.later}
        </button>
      </div>
    </div>
  );
}
