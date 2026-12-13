import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "./api.ts";
import { DetailsScreen } from "./DetailsScreen.tsx";
import { PersonForm, type SavedNotice } from "./PersonForm.tsx";
import { useRoute } from "./route.ts";
import { SignInScreen } from "./SignInScreen.tsx";
import { TreeScreen } from "./TreeScreen.tsx";

/** 1.8.2: shown after a save that cut the story; no notice otherwise. */
const STORY_SHORTENED = "Story was shortened to 2,000 characters.";

/**
 * Which screen shows:
 * - not signed in (GET /api/me returns 401) → sign-in screen, whatever the address (9.1)
 * - signed in → the screen for the address: tree, "Add person", or Edit (§8.1)
 * Nothing is shown while the sign-in answer is still loading, so no screen flashes.
 *
 * A notice from the last save shows on the tree screen until the admin moves on.
 */
export function App() {
  const me = useQuery({ queryKey: ["me"], queryFn: fetchMe });
  const [route, go] = useRoute();
  const [notice, setNotice] = useState<string | null>(null);
  if (!me.data) return null;
  if (!me.data.signedIn) return <SignInScreen />;

  const onSaved = (saved: SavedNotice) => {
    setNotice(saved.storyShortened ? STORY_SHORTENED : null);
    // 6.7.1: after a save the view centers on that person, with one generation around them.
    go({ screen: "tree", centerId: saved.id });
  };
  const onCancel = () => {
    setNotice(null);
    go({ screen: "tree", centerId: null });
  };

  if (route.screen === "add") return <PersonForm key="add" id={null} onSaved={onSaved} onCancel={onCancel} />;
  if (route.screen === "edit") {
    return <PersonForm key={route.id} id={route.id} onSaved={onSaved} onCancel={onCancel} />;
  }
  if (route.screen === "details") {
    const { id } = route;
    return (
      <DetailsScreen
        key={id}
        id={id}
        onEdit={() => go({ screen: "edit", id })}
        onBack={() => go({ screen: "tree", centerId: id })}
        onOpenRelative={(other) => go({ screen: "details", id: other })}
        // 6.7.2: after a delete the view goes back to the own record (UOW-16); until then, the home page.
        onDeleted={() => go({ screen: "tree", centerId: null })}
      />
    );
  }
  return (
    <TreeScreen
      notice={notice}
      centerId={route.centerId}
      onAddPerson={() => {
        setNotice(null);
        go({ screen: "add" });
      }}
      onSelectPerson={(id) => {
        setNotice(null);
        go({ screen: "tree", centerId: id });
      }}
      onViewDetails={(id) => {
        setNotice(null);
        go({ screen: "details", id });
      }}
    />
  );
}
