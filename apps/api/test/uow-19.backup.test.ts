// UOW-19 — Weekly backups (Vision Doc §7.6.1, §7.6.4)
// Written test-first (2026-12-13) from §14. The rules that depend on how much time has
// passed are checked here; the end-to-end copy and restore are in e2e/tests/uow-19-backup.
import { describe, expect, it } from "vitest";
import { KEEP_COPIES, oldCopies } from "../src/backup.ts";
import { sqlForRestore } from "../../../tools/restore-backup/src/sql.ts";

const weekly = (weeks: number) => Array.from({ length: weeks }, (_, i) => `db/2026-${String(i + 1).padStart(2, "0")}-01T03-00-00-000Z.json`);

describe("§7.6.1 how many copies are kept", () => {
  it("AC-ft-170: after 6 weeks, exactly 4 copies are left, the newest kept", () => {
    const keys = weekly(6);
    const removed = oldCopies(keys);
    expect(removed).toEqual([keys[0], keys[1]]);
    const left = keys.filter((k) => !removed.includes(k));
    expect(left).toHaveLength(KEEP_COPIES);
    expect(left.at(-1)).toBe(keys.at(-1));
  });

  it("AC-ft-169: in the first weeks nothing is removed yet", () => {
    expect(oldCopies(weekly(1))).toEqual([]);
    expect(oldCopies(weekly(4))).toEqual([]);
  });

  it("removes the oldest first, whatever order the listing comes in", () => {
    const keys = weekly(5);
    expect(oldCopies([...keys].reverse())).toEqual([keys[0]]);
  });
});

describe("§7.6.4 a backup can be loaded into an empty database", () => {
  const backup = {
    madeAt: "2026-12-13T03:00:00.000Z",
    people: [
      { id: "p1", fullName: "Ravi Mehta", gender: "MALE", status: "ALIVE", version: 1, story: "He planted the mango tree.", fatherId: null, motherId: null },
      { id: "p2", fullName: "Arun Mehta", gender: "MALE", status: "ALIVE", version: 2, story: null, fatherId: "p1", motherId: null },
    ],
    spouseLinks: [{ personA: "p1", personB: "p2", status: "CURRENT", marriageYear: 1999, marriageMonth: null, marriageDay: null }],
    photos: [{ id: "ph1", personId: "p2", objectKey: "people/p2/ph1.jpg", width: 800, height: 600, bytes: 1234, createdAt: "2026-12-01T00:00:00.000Z" }],
    admin: [{ username: "admin", passwordHash: "pbkdf2$fake", ownPersonId: "p2" }],
  };

  it("writes people before the links and photos that point at them", () => {
    const sql = sqlForRestore(backup);
    expect(sql.indexOf("INSERT INTO people")).toBeLessThan(sql.indexOf("INSERT INTO spouse_links"));
    expect(sql.indexOf("INSERT INTO people")).toBeLessThan(sql.indexOf("INSERT INTO photos"));
  });

  it("keeps the fields, the links and the stories", () => {
    const sql = sqlForRestore(backup);
    expect(sql).toContain("'Ravi Mehta'");
    expect(sql).toContain("'He planted the mango tree.'");
    expect(sql).toContain("'p1', 'p2', 'CURRENT', 1999");
    expect(sql).toContain("'people/p2/ph1.jpg'");
    expect(sql).toContain("'admin', 'pbkdf2$fake', 'p2'");
  });

  it("a copy made before names were split gets its first and last name from the full name", () => {
    const sql = sqlForRestore(backup);
    expect(sql).toContain("'Ravi Mehta', 'Ravi', 'Mehta'");
  });

  it("a quote in a story can't break the SQL", () => {
    const sql = sqlForRestore({ ...backup, people: [{ ...backup.people[0]!, story: "O'Brien's tale" }] });
    expect(sql).toContain("'O''Brien''s tale'");
  });
});
