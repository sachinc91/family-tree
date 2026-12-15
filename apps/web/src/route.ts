// The screen addresses (§8.1). Only a handful exist, so a tiny router is enough.
import { useEffect, useState } from "react";
import type { TreeView } from "./treeView.ts";

/**
 * - "/"                → the tree (centered on the own record once UOW-16 adds it)
 * - "/tree/<id>"       → the tree centered on that person (6.1, 6.7)
 *   "?view=extended" or "?view=relationship" picks the view (6.3.9); none means Surname Family
 * - "/people/new"      → Add person
 * - "/spellings"       → Check spellings (8.3)
 * - "/relation?a=&b="  → how two people are related (6.8); either may be missing
 * - "/people/<id>"     → that person's full record ("View details", 6.4)
 * - "/people/<id>/edit"→ Edit person
 */
export type Route =
  | { screen: "tree"; centerId: string | null; view?: TreeView }
  | { screen: "add" }
  | { screen: "spellings" }
  | { screen: "relation"; a: string | null; b: string | null }
  | { screen: "details"; id: string }
  | { screen: "edit"; id: string };

const VIEWS: readonly TreeView[] = ["surname", "extended", "relationship"];

export function parseRoute(pathname: string, search = ""): Route {
  if (pathname === "/people/new") return { screen: "add" };
  if (pathname === "/spellings") return { screen: "spellings" };
  if (pathname === "/relation") {
    const query = new URLSearchParams(search);
    return { screen: "relation", a: query.get("a") || null, b: query.get("b") || null };
  }
  const edit = /^\/people\/([^/]+)\/edit$/.exec(pathname);
  if (edit) return { screen: "edit", id: decodeURIComponent(edit[1]!) };
  const details = /^\/people\/([^/]+)$/.exec(pathname);
  if (details) return { screen: "details", id: decodeURIComponent(details[1]!) };
  const tree = /^\/tree\/([^/]+)$/.exec(pathname);
  const asked = new URLSearchParams(search).get("view");
  const view = VIEWS.find((v) => v === asked) ?? "surname";
  if (tree) return { screen: "tree", centerId: decodeURIComponent(tree[1]!), view };
  return { screen: "tree", centerId: null, view };
}

export function pathFor(route: Route): string {
  if (route.screen === "add") return "/people/new";
  if (route.screen === "spellings") return "/spellings";
  if (route.screen === "relation") {
    const query = new URLSearchParams();
    if (route.a) query.set("a", route.a);
    if (route.b) query.set("b", route.b);
    const text = query.toString();
    return text ? `/relation?${text}` : "/relation";
  }
  if (route.screen === "edit") return `/people/${encodeURIComponent(route.id)}/edit`;
  if (route.screen === "details") return `/people/${encodeURIComponent(route.id)}`;
  const query = route.view && route.view !== "surname" ? `?view=${route.view}` : "";
  return (route.centerId ? `/tree/${encodeURIComponent(route.centerId)}` : "/") + query;
}

/** The current screen, kept in the address bar so Back and reload work. */
export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname, window.location.search));
  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname, window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = (next: Route) => {
    window.history.pushState(null, "", pathFor(next));
    setRoute(next);
  };
  return [route, go];
}
