import { titleCase } from "@family-tree/shared";
import { NO_DATE, type SpouseEntry, type SpouseStatus } from "./api.ts";
import { DateInput, Messages } from "./FormParts.tsx";
import { IconPlus } from "./Icons.tsx";
import { useShownName } from "./language.tsx";
import { NewPerson, Picker, RemoveButton } from "./ParentField.tsx";

const STATUS_LABELS: Record<SpouseStatus, string> = { CURRENT: "Current", DIVORCED: "Divorced", WIDOWED: "Widowed" };

/** What a spouse entry is called: a saved person's full name, or what has been typed so far. */
function newName(who: NonNullable<SpouseEntry["who"]>): string {
  return who.kind === "existing" ? who.fullName : titleCase(`${who.firstName} ${who.lastName}`.trim());
}

/**
 * The Spouses part of the Add / Edit form (§8.1, 2.6): each spouse with a status (current,
 * divorced or widowed) and an optional marriage date. A person may have several (2.6.1).
 *
 * What shows, and when:
 * - "Add spouse" always; it adds an entry for picking or creating the person (3.1).
 * - An entry still being filled ("New spouse"): the search box and "Create a new person";
 *   once a person is picked or being created, it becomes "Spouse: {name}".
 * - Every entry: status, marriage date and "Remove" (3.5: removing takes the link away
 *   from both people when saved, 2.6.2).
 * Each entry's §4 messages show under it (§8.1); the rules are checked on Save (2.7, 2.9).
 *
 * UNCONFIRMED (not in the Vision Doc): a new entry starts with no status chosen; saving one
 * without a status shows "Choose a status for each spouse."
 */
export function SpouseList(props: { value: SpouseEntry[]; onChange: (value: SpouseEntry[]) => void; messagesFor: (field: string) => string[] }) {
  const { value, onChange, messagesFor } = props;
  const shown = useShownName();
  const update = (key: string, change: Partial<SpouseEntry>) => onChange(value.map((s) => (s.key === key ? { ...s, ...change } : s)));
  const remove = (key: string) => onChange(value.filter((s) => s.key !== key));
  const add = () => onChange([...value, { key: crypto.randomUUID(), who: null, status: null, marriageDate: NO_DATE }]);

  return (
    <fieldset className="rounded-xl border border-line p-3">
      <legend className="label px-1">Spouses</legend>
      <div className="mt-1 flex flex-col gap-3">
        {value.map((spouse) => {
          // The server numbers only the entries that were sent: those with a person.
          const sentIndex = spouse.who === null ? -1 : value.filter((s) => s.who !== null).indexOf(spouse);
          const name = spouse.who === null ? "New spouse" : `Spouse: ${shown(newName(spouse.who)) || "new person"}`;
          return (
            <section key={spouse.key} role="group" aria-label={name} className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2 p-3">
              {spouse.who === null && (
                <Picker
                  onPick={(p) => update(spouse.key, { who: { kind: "existing", id: p.id, fullName: p.fullName, lastName: p.lastName } })}
                  onCreate={() => update(spouse.key, { who: { kind: "new", firstName: "", lastName: "", gender: null, birthDate: NO_DATE } })}
                />
              )}
              {spouse.who?.kind === "existing" && <span className="rounded-lg bg-brand-soft px-3 py-2 font-medium break-words">{shown(spouse.who.fullName)}</span>}
              {spouse.who?.kind === "new" && (
                <NewPerson
                  id={`spouse-${spouse.key}`}
                  value={spouse.who}
                  removable={false}
                  onChange={(who) => update(spouse.key, { who: who as SpouseEntry["who"] })}
                />
              )}

              <div>
                <span id={`spouse-status-${spouse.key}`} className="label">Spouse status</span>
                <div role="radiogroup" aria-labelledby={`spouse-status-${spouse.key}`} className="mt-1.5 flex flex-wrap gap-2">
                  {(Object.keys(STATUS_LABELS) as SpouseStatus[]).map((status) => (
                    <label key={status} className="choice">
                      <input
                        type="radio"
                        name={`spouse-status-${spouse.key}`}
                        checked={spouse.status === status}
                        onChange={() => update(spouse.key, { status })}
                      />
                      {STATUS_LABELS[status]}
                    </label>
                  ))}
                </div>
              </div>

              <DateInput label="Marriage date" value={spouse.marriageDate} onChange={(marriageDate) => update(spouse.key, { marriageDate })} messages={[]} />
              <Messages messages={sentIndex < 0 ? [] : messagesFor(`spouses.${sentIndex}`)} />
              <div>
                <RemoveButton onClick={() => remove(spouse.key)} />
              </div>
            </section>
          );
        })}
        <div>
          <button type="button" onClick={add} className="btn btn-small">
            <IconPlus size={16} />
            Add spouse
          </button>
        </div>
      </div>
    </fieldset>
  );
}
