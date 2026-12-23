import type { Copy } from "../../catalog";
import { useShare } from "./useShare";

export function ShareSheet({ copy, close }: { copy: Copy; close: () => void }) {
  const { state, url, share } = useShare();
  return (
    <div className="share-sheet glass">
      <img src="/media/cat.png" alt="" />
      <h2>{copy.share.headline}</h2>
      <p>{copy.share.body}</p>
      {state === "manual" ? (
        <input
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="copy-url"
        />
      ) : (
        <button className="share-action" onClick={share}>
          {state === "copied" ? copy.share.copied : copy.share.action}
        </button>
      )}
      <button className="dialog-dismiss" data-autofocus onClick={close}>
        {copy.share.dismiss}
      </button>
    </div>
  );
}
