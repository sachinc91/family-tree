// The one Worker (Vision Doc §9.2): screens are served as static assets by
// wrangler.jsonc; this app handles /api/*.
import { Hono } from "hono";
import { runWeeklyBackup } from "./backup.ts";
import { requireSession, sameSiteOnly, signIn, signOut } from "./auth.ts";
import type { AppEnv } from "./env.ts";
import { getMe, putMe } from "./me.ts";
import { findNameWords, listNameWords, saveNameWord, saveNameWords, suggestNameWord } from "./nameWords.ts";
import { addPhoto, deletePhoto, getPhotoFile, setProfilePhoto } from "./photos.ts";
import { addAncestors, addChildren, addPerson, deletePerson, editPerson, getPerson } from "./people.ts";
import { getAround, getFamily, searchPeople } from "./tree.ts";

const app = new Hono<AppEnv>();

// §7.1.1 first, so a request from another website is refused before anything else runs.
app.use("/api/*", sameSiteOnly);
app.use("/api/*", requireSession);

app.post("/api/session", signIn);
app.delete("/api/session", signOut);

app.get("/api/me", getMe);
app.put("/api/me", putMe);

app.get("/api/name-words", listNameWords);
app.post("/api/name-words", findNameWords);
app.put("/api/name-words", saveNameWords);
app.get("/api/name-words/:word", suggestNameWord);
app.put("/api/name-words/:word", saveNameWord);

app.get("/api/people", searchPeople);
app.get("/api/people/:id", getPerson);
app.post("/api/people", addPerson);
app.put("/api/people/:id", editPerson);
app.delete("/api/people/:id", deletePerson);
app.post("/api/people/:id/ancestors", addAncestors);
app.post("/api/people/:id/children", addChildren);
app.get("/api/people/:id/around", getAround);
app.get("/api/people/:id/family", getFamily);
app.post("/api/people/:id/photos", addPhoto);
app.get("/api/photos/:id", getPhotoFile);
app.delete("/api/photos/:id", deletePhoto);
app.put("/api/people/:id/profile-photo", setProfilePhoto);

export default {
  fetch: app.fetch,
  /** §7.6.1: the weekly database copy, run by the cron trigger in wrangler.jsonc. */
  scheduled: async (controller: ScheduledController, env: AppEnv["Bindings"]) => {
    await runWeeklyBackup(env, new Date(controller.scheduledTime));
  },
} satisfies ExportedHandler<AppEnv["Bindings"]>;
