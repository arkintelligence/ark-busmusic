// One API script for the entire app, including StrictMode's development remount.
type VideoWindow = Window & {
  YT?: typeof YT;
  onYouTubeIframeAPIReady?: () => void;
};
let loading: Promise<typeof YT> | undefined;

export function loadYouTube(): Promise<typeof YT> {
  const host = window as VideoWindow;
  if (host.YT?.Player) return Promise.resolve(host.YT);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      delete host.onYouTubeIframeAPIReady;
      reject(new Error("YouTube could not load"));
    };
    const timer = setTimeout(fail, 15000);
    host.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      delete host.onYouTubeIframeAPIReady;
      if (host.YT?.Player) resolve(host.YT);
      else fail();
    };
    script.onerror = fail;
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.head.append(script);
  });
  return loading;
}
