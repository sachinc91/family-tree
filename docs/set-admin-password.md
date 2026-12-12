# Set or change the admin password

The site keeps only a hash of the password, never the password itself (9.2.4). To set it or change it, make a hash on your own computer and put that hash into the database.

## 1. Make the hash

From the project folder:

```sh
corepack pnpm hash-password
```

It asks for the password twice, without showing it on screen. It prints one line that starts with `pbkdf2-sha256$`. That line is the hash. Copy the whole line.

- If the two passwords don't match, it says "Passwords don't match. Nothing was hashed." Run it again.
- An empty password is refused.

## 2. Put the hash in the database

The hash contains `$` signs. If you paste it straight into a command, the shell treats each `$…` part as a variable and removes it, which saves a broken hash. So put the hash in a variable first, inside **single quotes**, then use the variable. This works the same in Git Bash and in PowerShell.

Run these from `apps/api`.

**Git Bash:**

```sh
H='<paste the whole hash here>'
```

**PowerShell:**

```powershell
$H = '<paste the whole hash here>'
```

Then, in either shell:

**First time** (there's no admin row yet):

```sh
corepack pnpm exec wrangler d1 execute DB --remote --command "INSERT INTO admin (username, password_hash) VALUES ('admin', '$H');"
```

**To change the password:**

```sh
corepack pnpm exec wrangler d1 execute DB --remote --command "UPDATE admin SET password_hash = '$H';"
```

Leave out `--remote` to change the local development database.

**Check it saved whole.** This should print 3 and a length of about 90:

```sh
corepack pnpm exec wrangler d1 execute DB --remote --command "SELECT length(password_hash) - length(replace(password_hash, char(36), '')) AS dollar_signs, length(password_hash) AS len FROM admin;"
```

## Notes

- Changing the password doesn't sign out devices that are already signed in. Their sessions keep working until they expire, which is 30 days after sign-in.
- The site has no screen for changing or resetting the password (AC-ft-116). This command is the only way.
- The hash strength (100,000 iterations) still needs to be confirmed against the free-plan CPU limit. It is open as OQ-55 (c).
