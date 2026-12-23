export function formatTime(seconds: number) {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}
export function limitTime(seconds: number, duration: number) {
  return Math.min(Math.max(0, seconds), Math.max(0, duration));
}
