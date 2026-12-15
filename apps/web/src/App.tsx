import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchMe, setOwnRecord } from "./api.ts";
import { OwnRecordPrompt } from "./OwnRecordPrompt.tsx";
import { DetailsScreen } from "./DetailsScreen.tsx";
import { PersonForm, type SavedNotice } from "./PersonForm.tsx";
import { useRoute } from "./route.ts";
import { SignInScreen } from "./SignInScreen.tsx";
import { RelationScreen } from "./RelationScreen.tsx";
import { SpellingsScreen } from "./SpellingsScreen.tsx";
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
  const queryClient = useQueryClient();
  const [route, go] = useRoute();
  const [notice, setNotice] = useState<string | null>(null);
  if (!me.data) return null;
  if (!me.data.signedIn) return <SignInScreen />;

  const own = me.data.ownPersonId;
  const chooseOwn = async (id: string) => {
    await setOwnRecord(id);
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    go({ screen: "tree", centerId: id });
  };
  // 7.1: no own record yet → the prompt, whatever the address. "Create my record" opens the
  // add form; the person saved there becomes the own record.
  if (own === null && route.screen !== "add") {
    return <OwnRecordPrompt treeIsEmpty={me.data.treeIsEmpty} onPick={chooseOwn} onCreate={() => go({ screen: "add" })} />;
  }

  const onSaved = async (saved: SavedNotice) => {
    if (own === null) await chooseOwn(saved.id);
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
  if (route.screen === "spellings") return <SpellingsScreen onBack={() => go({ screen: "tree", centerId: null })} />;
  if (route.screen === "relation") {
    return (
      <RelationScreen
        a={route.a}
        b={route.b}
        onChange={(a, b) => go({ screen: "relation", a, b })}
        onBack={() => go({ screen: "tree", centerId: route.a })}
        onOpenPerson={(id) => go({ screen: "details", id })}
      />
    );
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
        onFindRelation={own && own !== id ? () => go({ screen: "relation", a: own, b: id }) : undefined}
        // 6.7.2: after a delete the view goes back to the own record.
        onDeleted={async () => {
          // 5.5: deleting the own record brings the prompt back; otherwise 6.7.2.
          await queryClient.invalidateQueries({ queryKey: ["me"] });
          go({ screen: "tree", centerId: null });
        }}
      />
    );
  }
  const view = route.view ?? "surname";
  return (
    <TreeScreen
      notice={notice}
      centerId={route.centerId ?? own}
      view={view}
      onChangeView={(next) => go({ screen: "tree", centerId: route.centerId, view: next })}
      onCenter={(id) => {
        setNotice(null);
        go({ screen: "tree", centerId: id, view });
      }}
      onAddPerson={() => {
        setNotice(null);
        go({ screen: "add" });
      }}
      onSelectPerson={(id) => {
        setNotice(null);
        go({ screen: "tree", centerId: id, view });
      }}
      onFindRelation={() => {
        setNotice(null);
        go({ screen: "relation", a: route.centerId ?? own, b: null });
      }}
      onCheckSpellings={() => {
        setNotice(null);
        go({ screen: "spellings" });
      }}
      onViewDetails={(id) => {
        setNotice(null);
        go({ screen: "details", id });
      }}
      onEdit={(id) => {
        setNotice(null);
        go({ screen: "edit", id });
      }}
    />
  );
}
