// UOW-01 — Walking skeleton: sign-in to an empty app
// Written test-first (2026-12-13) from Vision Doc v0.18 §14, before any implementation.
//
// AC-ft-111 | Req 9.1 | SC-16 | security
//   Given  Nobody is signed in
//   When   A tester replays, without a signed-in session, the request the tree page makes to load people
//   Then   No person data is returned
//
// Interface used (Vision Doc §11): "Every endpoint except sign-in needs a signed-in
// session; without one it returns 401 and no data (9.1)."
import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

// The person-data requests the tree page can make (§11). The ids are arbitrary:
// the session check must answer before any lookup, so the id never matters.
const PERSON_DATA_REQUESTS = [
  "/api/me",
  "/api/people?search=Mehta",
  "/api/people/1",
  "/api/people/1/around",
  "/api/photos/1",
];

describe("AC-ft-111: person-data requests without a signed-in session", () => {
  it.each(PERSON_DATA_REQUESTS)(
    "GET %s with no session returns 401 and no person data",
    async (path) => {
      // Given nobody is signed in: the request carries no session cookie.
      // When the tree page's request is replayed without a session:
      const response = await SELF.fetch(`https://family-tree.test${path}`);
      const body = await response.text();

      // Then no person data is returned.
      expect(response.status).toBe(401);
      expect(body).not.toMatch(/fullName|ownPersonId|"people"|nodeLine/);
    },
  );
});
