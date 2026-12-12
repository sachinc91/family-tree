import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "./api.ts";
import { SignInScreen } from "./SignInScreen.tsx";
import { TreeScreen } from "./TreeScreen.tsx";

/**
 * Which screen shows (confirmed with the owner, 2026-12-13):
 * - not signed in (GET /api/me returns 401) → sign-in screen   (9.1, AC-ft-109)
 * - signed in     (GET /api/me returns 200) → tree screen      (9.2.1, AC-ft-112)
 * Nothing is shown while that answer is still loading, so no screen flashes.
 */
export function App() {
  const me = useQuery({ queryKey: ["me"], queryFn: fetchMe });
  if (!me.data) return null;
  return me.data.signedIn ? <TreeScreen /> : <SignInScreen />;
}
