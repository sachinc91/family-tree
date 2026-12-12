// The hash command (Vision Doc 9.2.7): asks for a password and prints its hash, for the
// owner to paste into the admin row in D1 (9.2.2). Uses the same hashPassword as the
// server, so whatever it prints is what sign-in checks against.
//
// Run from the repo root:  corepack pnpm hash-password
// - In a terminal: typing is hidden, and the password is asked twice (owner, 2026-12-13).
// - Piped input (scripts, tests): one line is read, with no repeat.
// - The hash alone goes to standard output; prompts and messages go to standard error.
// - An empty password is refused (owner, 2026-12-13).
import { hashPassword } from "../../../packages/shared/src/password.ts";

async function readPipedLine(): Promise<string> {
  let text = "";
  for await (const chunk of process.stdin) text += chunk;
  return text.split(/\r?\n/)[0] ?? "";
}

function askHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    process.stderr.write(prompt);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    let value = "";
    const finish = (error?: Error) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stderr.write("\n");
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") return finish();
        if (ch === "\u0003") return finish(new Error("Cancelled.")); // Ctrl+C
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1); // Backspace
        else value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function main(): Promise<number> {
  let password: string;
  if (process.stdin.isTTY) {
    password = await askHidden("Password: ");
    const repeat = await askHidden("Repeat password: ");
    if (password !== repeat) {
      process.stderr.write("Passwords don't match. Nothing was hashed.\n");
      return 1;
    }
  } else {
    password = await readPipedLine();
  }

  if (password === "") {
    process.stderr.write("Password can't be empty.\n");
    return 1;
  }

  process.stdout.write(`${await hashPassword(password)}\n`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  },
);
