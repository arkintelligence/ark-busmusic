import type { Track } from "../../catalog/index.ts";

export type Queue = { tracks: Track[]; index: number; shuffled: boolean };
export type Bookmark = {
  id: string;
  seconds: number;
  shuffled: boolean;
  seed: number;
};

function shuffle(tracks: Track[], seed: number) {
  // Storing a small seed makes the order repeatable across refreshes.
  const copy = tracks.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function restoreQueue(tracks: Track[], saved: unknown, seed: number) {
  const bookmark = saved as Partial<Bookmark> | null;
  const shuffled = bookmark?.shuffled !== false;
  const orderSeed = typeof bookmark?.seed === "number" ? bookmark.seed : seed;
  const order = shuffled ? shuffle(tracks, orderSeed) : tracks;
  const index = order.findIndex((t) => t.id === bookmark?.id);
  const start =
    index >= 0 &&
    typeof bookmark?.seconds === "number" &&
    Number.isFinite(bookmark.seconds)
      ? Math.max(0, bookmark.seconds)
      : 0;
  return {
    tracks: order,
    index: Math.max(0, index),
    shuffled,
    seed: orderSeed,
    start,
  };
}

export function moveIndex(current: number, delta: number, length: number) {
  return (((current + delta) % length) + length) % length;
}

export function flipShuffle(queue: Queue, original: Track[], seed: number) {
  const tracks = queue.shuffled ? original : shuffle(original, seed);
  const id = queue.tracks[queue.index].id;
  return {
    tracks,
    index: Math.max(
      0,
      tracks.findIndex((t) => t.id === id),
    ),
    shuffled: !queue.shuffled,
    seed,
  };
}
