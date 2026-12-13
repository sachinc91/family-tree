import type { DateBoxes, ParentChoice, PersonFields } from "./api.ts";

/** 4.2 message, exactly as in §4. */
const CHANGED_ELSEWHERE = "This person was changed somewhere else after you opened them.";

function showDate(d: DateBoxes): string {
  if (!d.year) return "";
  return d.day && d.month ? `${d.day.padStart(2, "0")}/${d.month.padStart(2, "0")}/${d.year}` : d.year;
}

function showParent(p: ParentChoice): string {
  if (!p) return "";
  return p.kind === "existing" ? p.fullName : `${p.fullName} (new)`;
}

const STATUS: Record<string, string> = { ALIVE: "Alive", DECEASED: "Deceased", CURRENT: "Current", DIVORCED: "Divorced", WIDOWED: "Widowed" };

/** Each field as one line of text, for comparing the two versions side by side. */
function lines(f: PersonFields): [string, string][] {
  return [
    ["Full name", f.fullName],
    ["Gender", f.gender === "MALE" ? "Male" : f.gender === "FEMALE" ? "Female" : ""],
    ["Birth date", showDate(f.birthDate)],
    ["Status", STATUS[f.status] ?? ""],
    ["Death date", f.status === "DECEASED" ? showDate(f.deathDate) : ""],
    ["Contact number", f.contactNumber],
    ["Alternate contact number", f.alternateContactNumber],
    ["Home address", f.homeAddress],
    ["Map location link", f.mapLink],
    ["Story", f.story],
    ["Father", showParent(f.father)],
    ["Mother", showParent(f.mother)],
    [
      "Spouses",
      f.spouses
        .filter((s) => s.who)
        .map((s) => `${showParent(s.who)}${s.status ? `, ${STATUS[s.status]}` : ""}${showDate(s.marriageDate) ? `, ${showDate(s.marriageDate)}` : ""}`)
        .join("; "),
    ],
  ];
}

/**
 * The concurrent-edit screen (§8.1, 4.2): the message, the newer version beside the admin's
 * changes (only the fields that differ), and the two buttons. It shows only after a save was
 * refused because the person had been saved somewhere else since this form opened.
 * Every value is shown as plain text (1.9).
 */
export function ConflictDialog(props: {
  mine: PersonFields;
  newer: PersonFields;
  busy: boolean;
  onOverwrite: () => void;
  onDiscard: () => void;
}) {
  const { mine, newer, busy, onOverwrite, onDiscard } = props;
  const theirs = new Map(lines(newer));
  const differing = lines(mine).filter(([label, value]) => theirs.get(label) !== value);

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="conflict-title" className="max-h-full w-full max-w-xl overflow-auto rounded bg-white p-4">
        <p id="conflict-title" className="mb-3 font-semibold">
          {CHANGED_ELSEWHERE}
        </p>
        <table className="mb-4 w-full text-left text-sm">
          <thead>
            <tr>
              <th className="pr-2"></th>
              <th className="pr-2">Newer version</th>
              <th>Your changes</th>
            </tr>
          </thead>
          <tbody>
            {differing.map(([label, value]) => (
              <tr key={label} className="align-top">
                <th className="pr-2 font-normal">{label}</th>
                <td className="pr-2 break-words">{theirs.get(label) || "—"}</td>
                <td className="break-words">{value || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={onOverwrite} className="min-h-11 rounded border px-3">
            Overwrite with my changes
          </button>
          <button type="button" disabled={busy} onClick={onDiscard} className="min-h-11 rounded border px-3">
            Discard my changes
          </button>
        </div>
      </div>
    </div>
  );
}
