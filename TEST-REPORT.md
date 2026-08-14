# BuyNest — Supabase Storage Hardening & Test Report

Date: 2026-08-12

## Changes made

- Updated `supabase/config.toml` to the supplied BuyNest Supabase project ID: `lyorzauybibrzizuwdhf`.
- Kept the frontend Supabase configuration limited to the URL and publishable key.
- Added/retained the idempotent `product-images` Storage migration with:
  - public bucket
  - 5 MB file limit
  - JPEG/PNG/WEBP/GIF MIME restrictions
  - public read policy
  - seller-only insert/update/delete policies scoped to the seller's user-ID folder
- Kept the seller upload flow ordered correctly: upload image first, obtain its public URL, then insert the product. This prevents the `products.image_url` NOT NULL failure.
- Added rollback cleanup: if product insertion fails after the image upload, the uploaded object is removed.
- Improved Storage error handling so bucket-not-found and permission/RLS failures produce actionable messages instead of a generic failure.
- Added `npm run verify:supabase-storage`, which checks whether the configured `product-images` bucket is reachable using the frontend-safe publishable key.
- Updated the README with exact one-time Supabase Storage setup instructions and frontend environment-variable guidance.

## Automated/static checks

| Check | Result |
|---|---|
| TypeScript source files (`.ts`/`.tsx`) | PASS — 0 source files found |
| Storage migration present | PASS |
| `product-images` references in application/migrations | PASS |
| Supabase project ID in `supabase/config.toml` | PASS — `lyorzauybibrzizuwdhf` |
| Frontend `.env` contains only public Supabase credentials | PASS — no `SUPABASE_SECRET_KEY` value present |
| Storage verification script syntax | PASS — Node parsed `scripts/verify-supabase-storage.mjs` |
| `npm install` in this execution environment | NOT COMPLETED — registry/network access timed out; offline cache was incomplete |
| `npm run verify:supabase-storage` against live Supabase | BLOCKED — this execution environment has no outbound DNS/network access (`fetch failed`) |
| Full Vite build/lint | NOT EXECUTED — dependencies could not be installed in this environment |

## What you must do once on your computer

1. Open the BuyNest project.
2. Run `npm install`.
3. Apply the Storage migration in the Supabase project:
   - `supabase db push`, if the Supabase CLI is linked, or
   - paste `supabase/migrations/20260811220000_product_image_storage_final.sql` into Supabase SQL Editor and run it.
4. Confirm **Storage → Buckets → product-images** exists and is public.
5. Run `npm run verify:supabase-storage`.
6. Run `npm run dev`.
7. Sign in as a seller and upload a product image.

## Expected successful result

The image should be stored at a path similar to:

`product-images/<seller-user-id>/<product-id>/<unique-file-name>`

The resulting public URL should be saved to `products.image_url`, and the product card/details page should fetch and display that URL automatically.

## Security note

A Supabase secret/service-role key must not be placed in the React/Vite frontend environment. The project archive does not include the secret key supplied in chat. If a real secret key was exposed, rotate it in the Supabase dashboard before production use.

## Corrected Storage Verification (2026-08-12)

The previous verifier called the Storage bucket metadata endpoint directly with a new-format `sb_publishable_...` key. That check can produce a misleading `404 Bucket not found` even when the public bucket exists. The verifier has been replaced with a public-object probe that distinguishes a missing bucket from a missing object.

The verifier does not use or require a Supabase secret key.

Run:

```powershell
npm run verify:supabase-storage
```

Expected result when the public `product-images` bucket exists:

```text
OK: Supabase Storage bucket 'product-images' exists and is publicly readable.
The probe object does not exist, which is expected.
```

The actual seller upload remains protected by the Storage RLS policies and requires an authenticated seller session.
