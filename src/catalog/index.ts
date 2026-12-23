import routes from "./routes.json";
import en from "./locales/en.json";
import bn from "./locales/bn.json";
import mr from "./locales/mr.json";

export type Track = {
  id: string;
  title: string;
  artist: string;
  rawTitle: string;
};
export type Route = (typeof routes)[number];
export type Copy = typeof en;
const dictionaries: Record<string, Copy> = { en, bn, mr };
const lists = import.meta.glob<Track[]>("./tracks/*.json", {
  import: "default",
});
export const languages = [
  { lang: "en", label: "EN", href: "/" },
  { lang: "bn", label: "বাং", href: "/bn" },
  { lang: "mr", label: "मरा", href: "/mr" },
];
export const routeFor = (path: string) =>
  routes.find((r) => r.href === (path.replace(/\/+$/, "") || "/")) ?? routes[0];
export const routesFor = (locale: string) =>
  routes.filter((r) => r.locale === locale);
export const copyFor = (route: Route) => dictionaries[route.locale];
export function loadPlaylist(route: Route) {
  return lists[`./tracks/${route.slug}.json`]();
}
export const withCount = (pattern: string, n: number) =>
  pattern.replace("{count}", String(n));
