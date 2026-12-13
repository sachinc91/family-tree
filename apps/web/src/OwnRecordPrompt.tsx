import { Logo } from "./Icons.tsx";
import { SearchBox } from "./SearchBox.tsx";

/** 7.2: shown when the tree has no people yet. */
const EMPTY_TREE = "Your family tree is empty. Add yourself as the first person.";

/**
 * 7.1: the first-login prompt. It can't be skipped: the tree isn't shown until the admin has
 * an own record. Pick an existing person, or create one. With nobody in the tree, only "create".
 */
export function OwnRecordPrompt(props: { treeIsEmpty: boolean; onPick: (id: string) => void; onCreate: () => void }) {
  const { treeIsEmpty, onPick, onCreate } = props;
  return (
    <main data-testid="own-record-prompt" className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="card flex w-full max-w-md flex-col items-center gap-5 p-6 text-center">
        <Logo size={56} />
        <h1 className="text-xl font-semibold">Who are you in this tree?</h1>
        {treeIsEmpty ? (
          <p className="text-ink-2">{EMPTY_TREE}</p>
        ) : (
          <div className="w-full text-left">
            <SearchBox onSelect={onPick} />
          </div>
        )}
        <button type="button" onClick={onCreate} className="btn btn-primary">
          Create my record
        </button>
      </div>
    </main>
  );
}
