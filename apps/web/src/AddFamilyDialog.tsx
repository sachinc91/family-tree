import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  ancestorLabel,
  ANCESTOR_MESSAGES,
  CHILDREN_MESSAGES,
  MOST_ANCESTORS,
  MOST_CHILDREN,
  readAncestorLines,
  titleCase,
  type AncestorLine,
} from "@family-tree/shared";
import { addAncestors, addChildren, searchPeople, type PersonDetails, type QuickAddResult } from "./api.ts";
import { IconPlus, IconX } from "./Icons.tsx";
import { useShownName } from "./language.tsx";

type Tab = "ancestors" | "children";

/**
 * "Add family" (Owner, 2026-12-20): one button on a person opens this, so the quick ways to add
 * people sit together instead of as separate buttons. Two tabs:
 * - Ancestors: the father line, one name per line (father first). Only for someone with no
 *   father; otherwise the tab says why.
 * - Children: a first name and gender for each, the other parent picked from the spouses.
 * The surname comes from the person and can be changed. Nothing is saved until "Save", and then
 * all of it at once.
 */
export function AddFamilyDialog(props: { person: PersonDetails; onClose: () => void; onSaved: (message: string) => void }) {
  const { person, onClose, onSaved } = props;
  const shown = useShownName();
  const queryClient = useQueryClient();
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>(person.father ? "children" : "ancestors");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  useEffect(() => panel.current?.focus(), []);

  /** Runs a save; on success, everything showing people is fetched again and the dialog closes. */
  const run = async (save: () => Promise<QuickAddResult>, done: string) => {
    setBusy(true);
    setMessages([]);
    try {
      const result = await save();
      if (!result.ok) {
        setMessages(result.messages);
        setBusy(false);
        return;
      }
      await Promise.all(["around", "details", "family", "ancestor-match"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
      onSaved(done);
    } catch {
      setMessages(["Couldn't save. Check the connection and try again."]);
      setBusy(false);
    }
  };
  const showMessages = (list: string[]) => setMessages(list);

  const name = shown(person.fullName);
  const tabButton = (value: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === value}
      onClick={() => {
        setTab(value);
        setMessages([]);
      }}
      className={`btn flex-1 ${tab === value ? "btn-primary" : "btn-quiet"}`}
    >
      {label}
    </button>
  );

  // On a phone this opens from the person sheet: drawn on the page itself, so the sheet can't clip it.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation(); // Escape closes this dialog only, not the sheet behind it
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-family-title"
        tabIndex={-1}
        ref={panel}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-2xl bg-surface p-5 shadow-card sm:rounded-2xl"
      >
        <h2 id="add-family-title" className="text-lg font-semibold break-words">
          Add family of {name}
        </h2>
        <div role="tablist" aria-label="What to add" className="flex gap-2 rounded-xl bg-surface-2 p-1">
          {tabButton("ancestors", "Ancestors")}
          {tabButton("children", "Children")}
        </div>

        {tab === "ancestors" &&
          (person.father ? (
            <p className="text-ink-2">
              {name} already has a father. Ancestors can be added only to someone with no father: open the oldest person in the father line and add them there.
            </p>
          ) : (
            <AncestorsForm person={person} busy={busy} onInvalid={showMessages} onSave={(list) => run(() => addAncestors(person.id, list), countText(list.length))} onCancel={onClose}>
              <Messages messages={messages} />
            </AncestorsForm>
          ))}
        {tab === "children" && (
          <ChildrenForm
            person={person}
            busy={busy}
            onInvalid={showMessages}
            onSave={(otherParentId, list) => run(() => addChildren(person.id, otherParentId, list), countText(list.length))}
            onCancel={onClose}
          >
            <Messages messages={messages} />
          </ChildrenForm>
        )}
        {tab === "ancestors" && person.father && (
          <button type="button" onClick={onClose} className="btn">
            Close
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

const countText = (n: number) => (n === 1 ? "Added 1 person." : `Added ${n} people.`);

function Messages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="error-text">
      {messages.map((m) => (
        <p key={m}>{m}</p>
      ))}
    </div>
  );
}

function Buttons(props: { busy: boolean; disabled: boolean; label: string; onSave: () => void; onCancel: () => void }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row-reverse">
      <button type="button" disabled={props.busy || props.disabled} onClick={props.onSave} className="btn btn-primary">
        {props.label}
      </button>
      <button type="button" disabled={props.busy} onClick={props.onCancel} className="btn">
        Cancel
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// Ancestors

function AncestorsForm(props: {
  person: PersonDetails;
  busy: boolean;
  onInvalid: (messages: string[]) => void;
  onSave: (ancestors: { firstName: string; lastName: string; deceased: boolean }[]) => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  const { person, busy, onInvalid, onSave, onCancel } = props;
  const shown = useShownName();
  const [surname, setSurname] = useState(person.lastName);
  const [text, setText] = useState("");
  /** "Deceased" ticks the admin changed, by line; untouched lines follow the default. */
  const [deceased, setDeceased] = useState<Record<number, boolean>>({});
  const lines = readAncestorLines(text, surname);
  // The father may well be alive; from the grandfather up, deceased is the likelier start.
  const isDeceased = (index: number) => deceased[index] ?? index > 0;
  const tooMany = lines.length > MOST_ANCESTORS;
  const namesakesOf = useNamesakes(lines, person.id);

  const save = () => {
    if (lines.length === 0) return onInvalid([ANCESTOR_MESSAGES.noNames]);
    onSave(lines.map((line, index) => ({ ...line, deceased: isDeceased(index) })));
  };

  return (
    <>
      <SurnameBox value={surname} onChange={setSurname} />
      {person.gender === "FEMALE" && <p className="hint">A married woman's surname is often her husband's. Make sure this is her father's surname.</p>}
      <label className="flex flex-col gap-1.5">
        <span className="label">Names, one per line, starting with the father</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={"Ramesh\nDattatray\nVithoba"} className="input" />
        <span className="hint">One word takes the surname above. If the surname changed, type it after the name, for example "Vithoba Patil".</span>
      </label>
      {lines.length > 0 && (
        <ol aria-label="Ancestors to add" className="flex flex-col divide-y divide-line rounded-xl border border-line">
          {lines.map((line, index) => {
            const namesakes = namesakesOf(line);
            const full = titleCase(`${line.firstName} ${line.lastName}`.trim());
            return (
              <li key={index} className="flex flex-col gap-1 px-3 py-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="w-36 shrink-0 text-sm text-ink-2">{ancestorLabel(index)}</span>
                  <span className="min-w-0 flex-1 font-medium break-words">{shown(full)}</span>
                  <label className="flex shrink-0 items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={isDeceased(index)} onChange={(e) => setDeceased((d) => ({ ...d, [index]: e.target.checked }))} />
                    Deceased
                  </label>
                </div>
                {line.lastName === "" && <p className="error-text text-sm">Enter a surname.</p>}
                {namesakes.length > 0 && (
                  <p className="text-sm text-ink-2">
                    Already on the tree: {namesakes.map(shown).join(", ")}. If it's the same person, remove this line and link him with Edit instead.
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {tooMany && <p className="error-text">{ANCESTOR_MESSAGES.tooMany}</p>}
      {props.children}
      <Buttons busy={busy} disabled={lines.length === 0 || tooMany} label={lines.length > 1 ? `Save ${lines.length} people` : "Save"} onSave={save} onCancel={onCancel} />
    </>
  );
}

/** People already on the tree with a line's first name and surname, looked up once typing pauses. */
function useNamesakes(lines: AncestorLine[], selfId: string): (line: AncestorLine) => string[] {
  const [settled, setSettled] = useState<AncestorLine[]>([]);
  const key = JSON.stringify(lines);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(JSON.parse(key) as AncestorLine[]), 500);
    return () => clearTimeout(timer);
  }, [key]);
  const found = useQueries({
    queries: settled.slice(0, MOST_ANCESTORS).map((line) => ({
      queryKey: ["ancestor-match", line.firstName.toLowerCase(), line.lastName.toLowerCase()],
      queryFn: () => searchPeople(`${line.firstName} ${line.lastName}`),
      staleTime: 30_000,
      enabled: line.lastName !== "",
    })),
  });
  return (line) => {
    const first = line.firstName.toLowerCase();
    const last = line.lastName.toLowerCase();
    const at = settled.findIndex((s) => s.firstName.toLowerCase() === first && s.lastName.toLowerCase() === last);
    const people = at >= 0 ? found[at]?.data : undefined;
    if (!people || last === "") return [];
    return people
      .filter((p) => p.id !== selfId && p.gender === "MALE")
      .map((p) => p.fullName)
      .filter((n) => n.toLowerCase().startsWith(`${first} `) && n.toLowerCase().endsWith(` ${last}`));
  };
}

// ---------------------------------------------------------------------------------------
// Children

type ChildRow = { key: number; firstName: string; gender: "MALE" | "FEMALE" | null };

function ChildrenForm(props: {
  person: PersonDetails;
  busy: boolean;
  onInvalid: (messages: string[]) => void;
  onSave: (otherParentId: string | null, children: { firstName: string; lastName: string; gender: "MALE" | "FEMALE" }[]) => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  const { person, busy, onInvalid, onSave, onCancel } = props;
  const shown = useShownName();
  // Current marriages first; with one current spouse, that's the likely other parent.
  const spouses = [...person.spouses].sort((a, b) => Number(b.status === "CURRENT") - Number(a.status === "CURRENT"));
  const current = spouses.filter((s) => s.status === "CURRENT");
  const [otherId, setOtherId] = useState<string>(current.length === 1 ? current[0]!.person.id : spouses.length === 1 ? spouses[0]!.person.id : "");
  // Children take the father's surname: the person's own for a man, the husband's for a woman.
  const surnameFor = (id: string) => (person.gender === "FEMALE" ? (spouses.find((s) => s.person.id === id)?.person.lastName ?? person.lastName) : person.lastName);
  const [surname, setSurname] = useState(() => surnameFor(otherId));
  const [rows, setRows] = useState<ChildRow[]>([{ key: 0, firstName: "", gender: null }]);
  const nextKey = useRef(1);
  const boxes = useRef(new Map<number, HTMLInputElement>());
  const [focusKey, setFocusKey] = useState<number | null>(null);
  useEffect(() => {
    if (focusKey !== null) boxes.current.get(focusKey)?.focus();
  }, [focusKey]);

  const addRow = () => {
    const key = nextKey.current++;
    setRows((r) => [...r, { key, firstName: "", gender: null }]);
    setFocusKey(key);
  };
  const change = (key: number, patch: Partial<ChildRow>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const filled = rows.filter((r) => r.firstName.trim() !== "");
  const tooMany = filled.length > MOST_CHILDREN;

  const save = () => {
    if (filled.length === 0) return onInvalid([CHILDREN_MESSAGES.noChildren]);
    const missing = filled.filter((r) => r.gender === null).map((r) => `Choose Male or Female for ${r.firstName.trim()}.`);
    if (missing.length > 0) return onInvalid(missing);
    onSave(
      otherId === "" ? null : otherId,
      filled.map((r) => ({ firstName: r.firstName.trim(), lastName: surname.trim(), gender: r.gender! })),
    );
  };

  return (
    <>
      <label className="flex flex-col gap-1.5">
        <span className="label">{person.gender === "MALE" ? "Mother" : "Father"}</span>
        <select
          value={otherId}
          onChange={(e) => {
            setOtherId(e.target.value);
            setSurname(surnameFor(e.target.value));
          }}
          className="input"
        >
          {spouses.map((s) => (
            <option key={s.person.id} value={s.person.id}>
              {shown(s.person.fullName)}
            </option>
          ))}
          <option value="">Not known</option>
        </select>
        {spouses.length === 0 && <span className="hint">No spouse is recorded. To add one, use Edit.</span>}
      </label>
      <SurnameBox value={surname} onChange={setSurname} />

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Children</legend>
        {rows.map((row, index) => (
          <div key={row.key} className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 p-2">
            <input
              ref={(el) => {
                if (el) boxes.current.set(row.key, el);
                else boxes.current.delete(row.key);
              }}
              value={row.firstName}
              onChange={(e) => change(row.key, { firstName: e.target.value })}
              onKeyDown={(e) => {
                // Enter on the last name box starts the next child, so names can be typed one after another.
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (index === rows.length - 1) addRow();
                  else setFocusKey(rows[index + 1]!.key);
                }
              }}
              aria-label={`Child ${index + 1} first name`}
              placeholder="First name"
              className="input min-w-0 flex-1"
            />
            <div role="radiogroup" aria-label={`Child ${index + 1} gender`} className="flex gap-1">
              {(["MALE", "FEMALE"] as const).map((value) => (
                <label key={value} className="choice">
                  <input type="radio" name={`child-${row.key}`} value={value} checked={row.gender === value} onChange={() => change(row.key, { gender: value })} />
                  {value === "MALE" ? "Male" : "Female"}
                </label>
              ))}
            </div>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}
                aria-label={`Remove child ${index + 1}`}
                className="btn btn-quiet h-11 w-11 shrink-0 px-0"
              >
                <IconX size={16} />
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={addRow} disabled={rows.length >= MOST_CHILDREN} className="btn btn-quiet self-start">
          <IconPlus size={16} />
          Add another child
        </button>
      </fieldset>
      {tooMany && <p className="error-text">{CHILDREN_MESSAGES.tooMany}</p>}
      {props.children}
      <Buttons
        busy={busy}
        disabled={filled.length === 0 || tooMany}
        label={filled.length > 1 ? `Save ${filled.length} children` : "Save"}
        onSave={save}
        onCancel={onCancel}
      />
    </>
  );
}

function SurnameBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label">Surname</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="input" />
    </label>
  );
}
