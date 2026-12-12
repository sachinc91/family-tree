// Shared e2e test data (fictional people and credentials), from Vision Doc §14.
// Owned by UOW-20; started here by UOW-01's test-first pass.

/** The admin credentials every sign-in test uses (password as in AC-ft-172–174). */
export const ADMIN = {
  username: "admin",
  password: "family-tree-77",
} as const;

/** One person, seeded so that "no person's name appears" can actually fail (AC-ft-109). */
export const SEEDED_PERSON = {
  id: "seed-ravi",
  fullName: "Ravi Mehta",
  gender: "MALE",
} as const;

/** The literal §4 / §8 strings the sign-in tests look for. */
export const TEXT = {
  usernameLabel: "Username",
  passwordLabel: "Password",
  signInButton: "Sign in",
  wrongCredentials: "Username or password is incorrect.", // 9.2.1
  tooManyAttempts: "Too many attempts. Try again in 15 minutes.", // 9.2.6
  signOutButton: "Sign out", // 9.2.5
} as const;

/** Test id the tree screen carries; the tree page lives at "/". */
export const TREE_SCREEN_TESTID = "tree-screen";
