// Prints waitlist entries as CSV. Contains personal data: keep the output private.
// Usage: node scripts/export-waitlist.mjs [creator|brand] > waitlist.csv
import fs from "node:fs";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n")
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");

const role = process.argv[2];
const filter = role ? `&role=eq.${encodeURIComponent(role)}` : "";
const res = await fetch(`${url}/rest/v1/waitlist_entries?select=*&order=created_at.asc${filter}`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
if (!res.ok) throw new Error(`Waitlist request failed: ${res.status}`);
const rows = await res.json();

const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
const cell = (v) => {
  const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
console.log(columns.join(","));
for (const r of rows) console.log(columns.map((c) => cell(r[c])).join(","));
console.error(`${rows.length} entr${rows.length === 1 ? "y" : "ies"} exported`);
