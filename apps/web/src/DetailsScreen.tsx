import { useQuery } from "@tanstack/react-query";
import { fetchPerson } from "./api.ts";

/**
 * The person's full record, opened by "View details" (6.4). UOW-12 fills it in with every
 * field and the labeled relatives (6.5, 6.6); for now it names the person and offers Edit.
 * Every value is shown as plain text (1.9).
 */
export function DetailsScreen({ id, onEdit, onBack }: { id: string; onEdit: () => void; onBack: () => void }) {
  const person = useQuery({ queryKey: ["person", id], queryFn: () => fetchPerson(id) });
  if (person.data === undefined) return null;
  if (person.data === null) return <p className="p-4">This person no longer exists.</p>;
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-4 text-xl">{person.data.fullName}</h1>
      <div className="flex gap-2">
        <button type="button" onClick={onEdit} className="min-h-11 rounded border px-3">
          Edit
        </button>
        <button type="button" onClick={onBack} className="min-h-11 rounded border px-3">
          Back to tree
        </button>
      </div>
    </main>
  );
}
