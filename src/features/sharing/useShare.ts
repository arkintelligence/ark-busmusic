import { useEffect, useState } from "react";
import { storage } from "../../shared/storage";
import { brand } from "../../shared/brand";

export function useShare() {
  const [state, setState] = useState<"ready" | "copied" | "manual">("ready");
  const url = brand.url;
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("ready"), 2400);
    return () => clearTimeout(timer);
  }, [state]);
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: brand.name, url });
        storage.write("shared", true);
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
      storage.write("shared", true);
    } catch {
      setState("manual");
    }
  }
  return { state, url, share };
}
