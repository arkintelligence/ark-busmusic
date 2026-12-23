import type { SyntheticEvent } from "react";
import { brand } from "./brand";

export function trackArtwork(id: string) {
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
}

export function showArtworkFallback(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  if (image.getAttribute("src") !== brand.logo) image.src = brand.logo;
}
