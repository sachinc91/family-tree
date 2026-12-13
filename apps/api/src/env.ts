import type { DrizzleD1Database } from "drizzle-orm/d1";

export type AppEnv = {
  Bindings: {
    DB: D1Database;
    /** Photo files, keyed by the photos row's object_key (§9.2, as changed by the owner). */
    PHOTOS: KVNamespace;
  };
};

/** The Drizzle handle the API passes around. */
export type Db = DrizzleD1Database;
