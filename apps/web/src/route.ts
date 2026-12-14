// The screen addresses (§8.1). Only a handful exist, so a tiny router is enough.
import { useEffect, useState } from "react";

/**
 * - "/"                → the tree (centered on the own record once UOW-16 adds it)
 * - "/tree/<id>"       → the tree centered on that person (6.1, 6.7)
 * - "/people/new"      → Add person
 * - "/spellings"       → Check spellings (8.3)
 * - "/people/<id>"     → that person's full record ("View details", 6.4)
 * - "/people/<id>/edit"→ Edit person
 */
export type Route =
  | { screen: "tree"; centerId: string | null }
  | { screen: "add" }
  | { screen: "spellings" }
  | { screen: "details"; id: string }
  | { screen: "edit"; id: string };

export function parseRoute(pathname: string): Route {
  if (pathname === "/people/new") return { screen: "add" };
  if (pathname === "/spellings") return { screen: "spellings" };
  const edit = /^\/people\/([^/]+)\/edit$/.exec(pathname);
  if (edit) return { screen: "edit", id: decodeURIComponent(edit[1]!) };
  const details = /^\/people\/([^/]+)$/.exec(pathname);
  if (details) return { screen: "details", id: decodeURIComponent(details[1]!) };
  const tree = /^\/tree\/([^/]+)$/.exec(pathname);
  if (tree) return { screen: "tree", centerId: decodeURIComponent(tree[1]!) };
  return { screen: "tree", centerId: null };
}

export function pathFor(route: Route): string {
  if (route.screen === "add") return "/people/new";
  if (route.screen === "spellings") return "/spellings";
  if (route.screen === "edit") return `/people/${encodeURIComponent(route.id)}/edit`;
  if (route.screen === "details") return `/people/${encodeURIComponent(route.id)}`;
  return route.centerId ? `/tree/${encodeURIComponent(route.centerId)}` : "/";
}

/** The current screen, kept in the address bar so Back and reload work. */
export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = (next: Route) => {
    window.history.pushState(null, "", pathFor(next));
    setRoute(next);
  };
  return [route, go];
}
