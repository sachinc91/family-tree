// User-visible strings, exactly as written in Vision Doc §4 (1.10: wording may be
// restyled by a later design spec but not changed without updating the Vision Doc).
export const MESSAGES = {
  wrongCredentials: "Username or password is incorrect.", // 9.2.1
  tooManyAttempts: "Too many attempts. Try again in 15 minutes.", // 9.2.6
} as const;
