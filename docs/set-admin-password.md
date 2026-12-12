# Set or change the admin password

The site keeps only a hash of the password, never the password itself (9.2.4). To set it or change it, make a hash on your own computer and put that hash into the database.

## 1. Make the hash

From the project folder:

```sh
corepack pnpm hash-password
```

It asks for the password twice, without showing it on screen. It prints one line that starts with `pbkdf2-sha256$`. That line is the hash.

- If the two passwords don't match, it says "Passwords don't match. Nothing was hashed." Run it again.
- An empty password is refused.

## 2. Put the hash in the database

Use single quotes around the hash. It contains `$` signs, and the shell would change them inside double quotes.

**First time** (there's no admin row yet):

```sh
cd apps/api
corepack pnpm exec wrangler d1 execute DB --remote --command "INSERT INTO admin (username, password_hash) VALUES ('admin', '<paste hash here>');"
```

**To change the password:**

```sh
cd apps/api
corepack pnpm exec wrangler d1 execute DB --remote --command "UPDATE admin SET password_hash = '<paste hash here>';"
```

Leave out `--remote` to change the local development database.

## Notes

- Changing the password doesn't sign out devices that are already signed in. Their sessions keep working until they expire, which is 30 days after sign-in.
- The site has no screen for changing or resetting the password (AC-ft-116). This command is the only way.
- The hash strength (100,000 iterations) still needs to be confirmed against the free-plan CPU limit. It is open as OQ-55 (c).
