// Runs the hash command the owner uses (9.2.7).
//
// Contract this sets for the UOW-02 build:
// - From the repo root, `corepack pnpm hash-password` runs it.
// - It asks for a password. When input is piped, it reads one line from standard input.
// - It prints the hash as the last line of standard output (prompts go to standard error).
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { STATE_DIR } from "./global-setup.ts";

const REPO_ROOT = resolve(STATE_DIR, "../..");

export function hashWithCommand(password: string): string {
  const out = execFileSync("corepack", ["pnpm", "hash-password"], {
    cwd: REPO_ROOT,
    input: `${password}\n`,
    encoding: "utf8",
    shell: true,
    env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
  });
  const lines = out.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hash = lines.at(-1);
  if (!hash) throw new Error("The hash command printed nothing");
  return hash;
}
