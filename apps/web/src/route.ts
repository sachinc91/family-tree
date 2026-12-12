// The screen addresses (§8.1). Only a handful exist, so a tiny router is enough.
import { useEffect, useState } from "react";

export type Route = { screen: "tree" } | { screen: "add" } | { screen: "edit"; id: string };

export function parseRoute(pathname: string): Route {
  if (pathname === "/people/new") return { screen: "add" };
  const edit = /^\/people\/([^/]+)\/edit$/.exec(pathname);
  if (edit) return { screen: "edit", id: decodeURIComponent(edit[1]!) };
  return { screen: "tree" };
}

export function pathFor(route: Route): string {
  if (route.screen === "add") return "/people/new";
  if (route.screen === "edit") return `/people/${encodeURIComponent(route.id)}/edit`;
  return "/";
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
