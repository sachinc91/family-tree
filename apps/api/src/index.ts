// The one Worker (Vision Doc §9.2): screens are served as static assets by
// wrangler.jsonc; this app handles /api/*.
import { Hono } from "hono";
import { requireSession, sameSiteOnly, signIn, signOut } from "./auth.ts";
import type { AppEnv } from "./env.ts";

const app = new Hono<AppEnv>();

// §7.1.1 first, so a request from another website is refused before anything else runs.
app.use("/api/*", sameSiteOnly);
app.use("/api/*", requireSession);

app.post("/api/session", signIn);
app.delete("/api/session", signOut);

// §11 GET /api/me. The own record arrives with UOW-16; until then there is none.
app.get("/api/me", (c) => c.json({ ownPersonId: null }));

export default app;
