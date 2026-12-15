import { useQuery } from "@tanstack/react-query";
import { englishSentence, marathiSentence, nameOf, relationBetween, type Relation } from "@family-tree/shared";
import { fetchDetails, fetchFamily, type TreePerson } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconArrowLeft, IconSwap } from "./Icons.tsx";
import { LanguageSelect, useLanguage, useShownName } from "./language.tsx";
import { SearchBox } from "./SearchBox.tsx";

/**
 * "How are they related?" (Vision Doc 6.8): pick two people and see what each is to the other,
 * in the chosen language, with the chain of people that joins them. Worked out in the browser
 * from the first person's whole connected family; nothing is stored.
 */
export function RelationScreen(props: {
  a: string | null;
  b: string | null;
  onChange: (a: string | null, b: string | null) => void;
  onBack: () => void;
  onOpenPerson: (id: string) => void;
}) {
  const { a, b, onChange, onBack, onOpenPerson } = props;
  const family = useQuery({
    queryKey: ["family", a],
    queryFn: () => fetchFamily(a!),
    enabled: a !== null,
    retry: 2,
    retryDelay: 500,
  });
  const people = family.data?.people;
  const ready = a !== null && b !== null && people !== undefined;
  const forward = ready ? relationBetween(people, family.data!.links, a, b) : null;
  const backward = ready ? relationBetween(people, family.data!.links, b, a) : null;
  const byId = new Map((people ?? []).map((p) => [p.id, p]));

  return (
    <main className="min-h-dvh bg-bg">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="btn btn-quiet -ml-3">
            <IconArrowLeft />
            Back to tree
          </button>
          <LanguageSelect />
        </div>
        <h1 className="text-2xl font-semibold">How are they related?</h1>

        <section className="card flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <PersonPicker label="First person" id={a} onChange={(id) => onChange(id, b)} />
          <button
            type="button"
            aria-label="Swap the two people"
            title="Swap"
            onClick={() => onChange(b, a)}
            disabled={a === null && b === null}
            className="btn self-center px-3"
          >
            <IconSwap />
          </button>
          <PersonPicker label="Second person" id={b} onChange={(id) => onChange(a, id)} />
        </section>

        {a !== null && b !== null && a === b && <p className="card text-ink-2">That's the same person. Pick someone else.</p>}
        {a !== null && b !== null && a !== b && family.isError && (
          <p role="alert" className="card text-ink-2">
            Couldn't load the family. Try again in a moment.
          </p>
        )}
        {ready && a !== b && !forward && (
          <p data-testid="no-relation" className="card text-ink-2">
            No connection found in the tree yet. Linking a missing father, mother or spouse may join them.
          </p>
        )}
        {forward && backward && (
          <section data-testid="relation-result" className="card flex flex-col gap-4">
            <RelationLine person={byId.get(b!)!} of={byId.get(a!)!} relation={forward.main} testId="relation-forward" />
            <div className="border-t border-line" />
            <RelationLine person={byId.get(a!)!} of={byId.get(b!)!} relation={backward.main} testId="relation-backward" />
            {forward.also && (
              <p data-testid="relation-also" className="text-sm text-ink-2">
                Also: <AlsoWord relation={forward.also} />
              </p>
            )}
            <Chain from={byId.get(a!)!} relation={forward.main} byId={byId} onOpenPerson={onOpenPerson} />
          </section>
        )}
      </div>
    </main>
  );
}

/** One person, picked by search; once picked, their name with a button to change it. */
function PersonPicker({ label, id, onChange }: { label: string; id: string | null; onChange: (id: string | null) => void }) {
  const shown = useShownName();
  const person = useQuery({ queryKey: ["details", id], queryFn: () => fetchDetails(id!), enabled: id !== null });
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="label text-ink-2">{label}</span>
      {id === null ? (
        <SearchBox label={`Search for the ${label.toLowerCase()}`} onSelect={onChange} />
      ) : (
        <div className="flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-2">
          {person.data && <Avatar gender={person.data.gender} size="h-8 w-8" profilePhotoId={person.data.profilePhotoId} />}
          <span data-testid="picked-name" className="min-w-0 flex-1 truncate font-medium">
            {person.data ? shown(person.data.fullName) : "…"}
          </span>
          <button type="button" onClick={() => onChange(null)} className="btn btn-quiet btn-small">
            Change
          </button>
        </div>
      )}
    </div>
  );
}

const firstName = (fullName: string) => fullName.split(" ")[0] ?? fullName;

/** "Ramdas is Sachin's father": the relation word large, the sentence under it, the other language smaller. */
function RelationLine({ person, of, relation, testId }: { person: TreePerson; of: TreePerson; relation: Relation; testId: string }) {
  const { language } = useLanguage();
  const shown = useShownName();
  const english = englishSentence(firstName(person.fullName), firstName(of.fullName), relation.name);
  const marathi = marathiSentence(shown(firstName(person.fullName)), shown(firstName(of.fullName)), relation.name, relation.described);
  const [main, other] = language === "mr" ? [marathi, english] : [english, marathi];
  return (
    <div data-testid={testId} className="flex flex-col gap-1">
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span data-testid="relation-word" className="text-2xl font-semibold text-brand">
          {language === "mr" ? relation.name.mr : relation.name.en}
        </span>
        {/* A common second word, e.g. बाबा for वडील. */}
        {language === "mr" && relation.name.alt && (
          <span data-testid="relation-alt" className="text-base text-ink-2">
            (किंवा {relation.name.alt})
          </span>
        )}
      </span>
      <p data-testid="relation-sentence" className="text-lg">
        {main}
      </p>
      <p lang={language === "mr" ? "en" : "mr"} className="text-sm text-ink-2">
        {other}
      </p>
    </div>
  );
}

function AlsoWord({ relation }: { relation: Relation }) {
  const { language } = useLanguage();
  return <span className="font-semibold text-ink">{language === "mr" ? relation.name.mr : relation.name.en}</span>;
}

/** The people that join them, each step named: Sachin → sister Asha → son Rohan. */
function Chain(props: { from: TreePerson; relation: Relation; byId: Map<string, TreePerson>; onOpenPerson: (id: string) => void }) {
  const { from, relation, byId, onOpenPerson } = props;
  const { language } = useLanguage();
  const shown = useShownName();
  const chip = (p: TreePerson) => (
    <button
      type="button"
      onClick={() => onOpenPerson(p.id)}
      className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface-2 py-1 pr-3 pl-1 text-sm font-medium hover:bg-surface"
    >
      <Avatar gender={p.gender} size="h-8 w-8" profilePhotoId={p.profilePhotoId} />
      {shown(p.fullName)}
    </button>
  );
  return (
    <div>
      <h2 className="card-title">How</h2>
      <ol aria-label="How they are related" className="flex flex-wrap items-center gap-2">
        <li>{chip(from)}</li>
        {relation.steps.map((step) => {
          const word = nameOf([step]).name;
          return (
            <li key={step.id} className="flex items-center gap-2">
              <span data-testid="chain-step" className="text-xs font-semibold text-ink-2 uppercase">
                → {language === "mr" ? word.mr : word.en} →
              </span>
              {chip(byId.get(step.id)!)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
