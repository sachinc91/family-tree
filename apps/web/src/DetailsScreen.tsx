import { useQuery } from "@tanstack/react-query";
import { fetchPerson } from "./api.ts";
import { Avatar } from "./Avatar.tsx";
import { IconArrowLeft } from "./Icons.tsx";

/**
 * The person's full record, opened by "View details" (6.4). UOW-12 fills it in with every
 * field and the labeled relatives (6.5, 6.6); for now it names the person and offers Edit.
 * Every value is shown as plain text (1.9).
 */
export function DetailsScreen({ id, onEdit, onBack }: { id: string; onEdit: () => void; onBack: () => void }) {
  const person = useQuery({ queryKey: ["person", id], queryFn: () => fetchPerson(id) });
  if (person.data === undefined) return null;
  if (person.data === null) return <p className="p-6 text-center text-ink-2">This person no longer exists.</p>;
  return (
    <main className="min-h-dvh bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-6">
        <button type="button" onClick={onBack} className="btn btn-quiet -ml-3 mb-3">
          <IconArrowLeft />
          Back to tree
        </button>
        <section className="card flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
          <Avatar gender={person.data.gender ?? "MALE"} size="h-20 w-20" />
          <h1 className="flex-1 text-2xl font-semibold break-words">{person.data.fullName}</h1>
          <button type="button" onClick={onEdit} className="btn btn-primary">
            Edit
          </button>
        </section>
      </div>
    </main>
  );
}
