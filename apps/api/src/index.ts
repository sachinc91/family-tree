// The one Worker (Vision Doc §9.2): screens are served as static assets by
// wrangler.jsonc; this app handles /api/*.
import { Hono } from "hono";
import { requireSession, signIn } from "./auth.ts";
import type { AppEnv } from "./env.ts";

const app = new Hono<AppEnv>();

app.use("/api/*", requireSession);

app.post("/api/session", signIn);

// §11 GET /api/me. The own record arrives with UOW-16; until then there is none.
app.get("/api/me", (c) => c.json({ ownPersonId: null }));

export default app;
