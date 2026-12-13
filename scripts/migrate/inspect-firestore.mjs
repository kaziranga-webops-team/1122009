// Read-only: counts every Firestore collection (including nested ones) and
// lists field names with their value types. Prints no field values.
// Run: node --env-file=.env.local scripts/migrate/inspect-firestore.mjs
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || "";
const sa = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
initializeApp({ credential: cert({ projectId: sa.project_id, clientEmail: sa.client_email, privateKey: sa.private_key?.replace(/\\n/g, "\n") }) });
const db = getFirestore();

const kind = (v) => v === null ? "null" : v instanceof Timestamp ? "timestamp" : Array.isArray(v) ? "array" : typeof v === "string" ? (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(v) ? "iso-tz" : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v) ? "local-datetime" : /^\d{4}-\d{2}-\d{2}$/.test(v) ? "date" : "string") : typeof v;

const stats = new Map(); // path pattern -> { count, fields: Map(name -> Set(kinds)) }
async function walk(coll, pattern) {
  const snap = await coll.get();
  const s = stats.get(pattern) ?? { count: 0, fields: new Map() };
  stats.set(pattern, s);
  for (const doc of snap.docs) {
    s.count++;
    for (const [k, v] of Object.entries(doc.data())) {
      if (!s.fields.has(k)) s.fields.set(k, new Set());
      s.fields.get(k).add(kind(v));
    }
    for (const sub of await doc.ref.listCollections()) await walk(sub, `${pattern}/*/${sub.id}`);
  }
}
for (const c of await db.listCollections()) await walk(c, c.id);
for (const [p, s] of [...stats].sort()) {
  console.log(`\n## ${p}  (${s.count})`);
  console.log([...s.fields].map(([k, ks]) => `${k}:${[...ks].join("|")}`).join("  "));
}
