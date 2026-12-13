import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { signIn } from "./api.ts";
import { Logo } from "./Icons.tsx";

/**
 * Sign-in screen (§8.1): Username, Password, "Sign in" button and nothing else; no other
 * links (9.2.3). The error line sits under the button. The mark above the form is a
 * picture only: no words are added to this screen.
 * The error line shows only when the last sign-in attempt was refused (9.2.1).
 */
export function SignInScreen() {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await signIn(username, password);
    setBusy(false);
    if (result.ok) {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } else {
      setError(result.message);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-soft to-bg p-4">
      <form onSubmit={onSubmit} className="card flex w-full max-w-sm flex-col gap-4 p-6 sm:p-8">
        <div className="mb-2 flex justify-center">
          <Logo size={56} />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="label">Username</span>
          <input
            name="username"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="label">Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </label>
        <button type="submit" disabled={busy} className="btn btn-primary mt-1">
          Sign in
        </button>
        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
