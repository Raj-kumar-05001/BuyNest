import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");
const env = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
const get = (name) => env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim().replace(/^['"]|['"]$/g, "");

const url = get("VITE_SUPABASE_URL");
const key = get("VITE_SUPABASE_PUBLISHABLE_KEY");
const bucket = "product-images";

if (!url || !key) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env");
  process.exit(1);
}

const base = url.replace(/\/$/, "");

async function readResponse(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch { return text; }
}

// New Supabase publishable keys are opaque (sb_publishable_...) rather than JWTs.
// A direct Storage /bucket/:id check can return a misleading 404 for a public
// client key even when the bucket exists. For a public bucket, probing a random
// public object URL is a reliable client-side check: an existing bucket returns
// "Object not found", while a missing bucket returns "Bucket not found".
const probePath = `__buynest_bucket_probe__/${crypto.randomUUID()}.txt`;
const probeUrl = `${base}/storage/v1/object/public/${encodeURIComponent(bucket)}/${probePath}`;

try {
  const response = await fetch(probeUrl, {
    headers: { apikey: key },
    cache: "no-store",
  });
  const body = await readResponse(response);
  const bodyText = typeof body === "string" ? body : JSON.stringify(body);
  const normalized = bodyText.toLowerCase();

  if (response.status === 404 && normalized.includes("object not found")) {
    console.log(`OK: Supabase Storage bucket '${bucket}' exists and is publicly readable.`);
    console.log("The probe object does not exist, which is expected.");
    console.log("Next: run the BuyNest seller image upload while signed in as a seller.");
    process.exit(0);
  }

  if (response.status === 404 && normalized.includes("bucket not found")) {
    console.error(`FAIL: Supabase Storage bucket '${bucket}' was not found.`);
    console.error("Create the bucket in Supabase Storage or apply the included storage migration.");
    process.exit(1);
  }

  if (response.ok) {
    console.log(`OK: Supabase Storage bucket '${bucket}' is reachable.`);
    process.exit(0);
  }

  console.error(`Storage bucket probe returned HTTP ${response.status}.`);
  console.error(bodyText || "No response body.");
  console.error("If the bucket exists in Supabase SQL/Storage, this is not a bucket-creation problem; check the project URL/key and public bucket setting.");
  process.exit(1);
} catch (error) {
  console.error(`Could not reach Supabase Storage: ${error.message}`);
  process.exit(1);
}
