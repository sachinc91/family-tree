import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { signIn } from "./api.ts";

/**
 * Sign-in screen (§8.1): Username, Password, "Sign in" button and nothing else; no other
 * links (9.2.3). The error line sits under the button.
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span>Username</span>
          <input
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="min-h-11 rounded border px-3"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-11 rounded border px-3"
          />
        </label>
        <button type="submit" disabled={busy} className="min-h-11 rounded border px-3">
          Sign in
        </button>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
