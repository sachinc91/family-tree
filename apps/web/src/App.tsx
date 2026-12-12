import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "./api.ts";
import { PersonForm } from "./PersonForm.tsx";
import { useRoute } from "./route.ts";
import { SignInScreen } from "./SignInScreen.tsx";
import { TreeScreen } from "./TreeScreen.tsx";

/**
 * Which screen shows:
 * - not signed in (GET /api/me returns 401) → sign-in screen, whatever the address (9.1)
 * - signed in → the screen for the address: tree, "Add person", or Edit (§8.1)
 * Nothing is shown while the sign-in answer is still loading, so no screen flashes.
 */
export function App() {
  const me = useQuery({ queryKey: ["me"], queryFn: fetchMe });
  const [route, go] = useRoute();
  if (!me.data) return null;
  if (!me.data.signedIn) return <SignInScreen />;

  const toTree = () => go({ screen: "tree" });
  if (route.screen === "add") return <PersonForm key="add" id={null} onDone={toTree} />;
  if (route.screen === "edit") return <PersonForm key={route.id} id={route.id} onDone={toTree} />;
  return <TreeScreen onAddPerson={() => go({ screen: "add" })} />;
}
