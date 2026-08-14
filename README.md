# BuyNest

BuyNest is a responsive ecommerce marketplace application for browsing products, managing a cart, placing orders, tracking deliveries, and managing seller listings. Prices are displayed in Indian Rupees (₹).

## Current project

This repository is the JavaScript/JSX version of the application.

- React source uses **JavaScript and JSX** only; there are no `.ts` or `.tsx` source files.
- Desktop navigation remains in the upper navigation bar.
- Mobile navigation switches to a **three-line hamburger menu** and opens the available navigation options when tapped.
- The browser tab uses the BuyNest shopping-bag favicon.
- The existing ecommerce routes, UI components, Supabase integration, cart, authentication, orders, seller dashboard, and payment flow are retained.

## Technology

- **React 19**
- **TanStack Router**
- **TanStack Start**
- **Vite**
- **Tailwind CSS**
- **Supabase**
- **Zustand**
- **TanStack Query**
- **Lucide React**
- **Sonner**

## Requirements

- Node.js with npm
- A configured Supabase project for database/auth functionality

## Install and run

From the project root:

```sh
npm install
npm run dev
```

For a production build:

```sh
npm run build
npm run preview
```

Other available scripts:

```sh
npm run build:dev
npm run lint
npm run format
```

If you previously installed dependencies from an older copy of the project, delete `node_modules` and any existing `package-lock.json`, then run `npm install` again so npm installs the dependencies from the current `package.json`.

## Environment

The project reads Supabase configuration from `.env`. A `.env.example` template is included.

Do not put private service-role credentials in client-side environment variables or commit private secrets to source control.

## Exact project layout

The following tree reflects the files included in this final project archive. Generated dependency/build folders are intentionally omitted.

```text
buynestwork
├── public/
│   └── buynest-favicon.svg
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── accordion.jsx
│   │   │   ├── alert-dialog.jsx
│   │   │   ├── alert.jsx
│   │   │   ├── aspect-ratio.jsx
│   │   │   ├── avatar.jsx
│   │   │   ├── badge.jsx
│   │   │   ├── breadcrumb.jsx
│   │   │   ├── button.jsx
│   │   │   ├── calendar.jsx
│   │   │   ├── card.jsx
│   │   │   ├── carousel.jsx
│   │   │   ├── chart.jsx
│   │   │   ├── checkbox.jsx
│   │   │   ├── collapsible.jsx
│   │   │   ├── command.jsx
│   │   │   ├── context-menu.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── drawer.jsx
│   │   │   ├── dropdown-menu.jsx
│   │   │   ├── form.jsx
│   │   │   ├── hover-card.jsx
│   │   │   ├── input-otp.jsx
│   │   │   ├── input.jsx
│   │   │   ├── label.jsx
│   │   │   ├── menubar.jsx
│   │   │   ├── navigation-menu.jsx
│   │   │   ├── pagination.jsx
│   │   │   ├── popover.jsx
│   │   │   ├── progress.jsx
│   │   │   ├── radio-group.jsx
│   │   │   ├── resizable.jsx
│   │   │   ├── scroll-area.jsx
│   │   │   ├── select.jsx
│   │   │   ├── separator.jsx
│   │   │   ├── sheet.jsx
│   │   │   ├── sidebar.jsx
│   │   │   ├── skeleton.jsx
│   │   │   ├── slider.jsx
│   │   │   ├── sonner.jsx
│   │   │   ├── switch.jsx
│   │   │   ├── table.jsx
│   │   │   ├── tabs.jsx
│   │   │   ├── textarea.jsx
│   │   │   ├── toggle-group.jsx
│   │   │   ├── toggle.jsx
│   │   │   └── tooltip.jsx
│   │   ├── order-status-tracker.jsx
│   │   ├── payment-dialog.jsx
│   │   ├── product-card.jsx
│   │   └── site-header.jsx
│   ├── hooks/
│   │   ├── use-auth.js
│   │   ├── use-mobile.jsx
│   │   └── use-theme.js
│   ├── integrations/
│   │   └── supabase/
│   │       ├── auth-attacher.js
│   │       ├── auth-middleware.js
│   │       ├── client.js
│   │       └── client.server.js
│   ├── lib/
│   │   ├── cart-store.js
│   │   ├── error-capture.js
│   │   ├── error-page.js
│   │   ├── format.js
│   │   ├── orders.functions.js
│   │   ├── payment-status.js
│   │   ├── payments.functions.js
│   │   └── utils.js
│   ├── routes/
│   │   ├── _authenticated/
│   │   │   ├── seller/
│   │   │   │   ├── index.jsx
│   │   │   │   ├── orders.jsx
│   │   │   │   ├── products.jsx
│   │   │   │   └── route.jsx
│   │   │   ├── checkout.jsx
│   │   │   ├── orders.$id.jsx
│   │   │   ├── orders.jsx
│   │   │   └── route.jsx
│   │   ├── __root.jsx
│   │   ├── auth.jsx
│   │   ├── cart.jsx
│   │   ├── category.$slug.jsx
│   │   ├── index.jsx
│   │   └── products.$id.jsx
│   ├── router.jsx
│   ├── routeTree.gen.js
│   ├── server.js
│   ├── start.js
│   └── styles.css
├── supabase/
│   ├── migrations/
│   │   ├── 20260724052424_9234c13a-f672-42e9-8661-1cf296aa2f5f.sql
│   │   ├── 20260724052448_8a9ada39-e519-4c26-9499-4a80ea652699.sql
│   │   ├── 20260730134418_404ba76d-d4a9-403c-813a-bc5961dd99f7.sql
│   │   ├── 20260730134450_dfa93307-7f60-4550-994e-98cc0f837632.sql
│   │   ├── 20260809043255_7f1c1120-044a-449d-b75e-7c043637ae9e.sql
│   │   ├── 20260809043803_46e52313-7679-4127-b0dd-1490820f3fe7.sql
│   │   ├── 20260809043827_e0b121a6-0499-4e71-a890-3bbdedba598b.sql
│   │   └── 20260811090000_create_product_image_storage.sql
│   └── config.toml
├── .env
├── .env.example
├── .gitignore
├── .prettierignore
├── .prettierrc
├── bunfig.toml
├── components.json
├── eslint.config.js
├── package.json
├── README.md
└── vite.config.js
```

## Important directories

- `src/routes/` — all application routes, including public pages and authenticated buyer/seller pages.
- `src/components/` — shared application and UI components.
- `src/hooks/` — reusable React hooks.
- `src/lib/` — cart, formatting, payment, order, and utility logic.
- `src/integrations/supabase/` — Supabase client and authentication integration.
- `src/styles.css` — global Tailwind CSS theme and application styles.
- `public/` — static browser assets, including the BuyNest favicon.
- `supabase/migrations/` — database and Supabase Storage migration history.
- `supabase/migrations/20260811090000_create_product_image_storage.sql` — creates the persistent `product-images` storage bucket and seller-only upload/update/delete policies.

## Responsive navigation

On desktop, the primary navigation links are displayed in the header. On mobile widths, the links are replaced by a hamburger button. The button opens a mobile navigation panel containing the available shop/category and account options. The menu closes after navigation and can also be closed with the close button.

## Browser branding

The favicon is `public/buynest-favicon.svg`, a BuyNest shopping-bag ecommerce icon.

## Seller product image uploads

Seller product creation now supports **two image sources**:

1. **Upload from local storage** — choose a JPG, PNG, WEBP, or GIF from the seller's device (maximum 5 MB). A preview is shown before the product is saved.
2. **Image URL** — the existing URL option remains available as an alternative.

When a seller selects a local image, the application uploads it to the Supabase Storage bucket named `product-images`. The uploaded object is stored under the seller's authenticated user ID, and its public URL is saved in the product's `image_url` column. This means the image remains available after the seller closes the browser or logs in again from another device.

### Storage security

The `product-images` bucket is public for storefront image display, while upload, update, and delete operations are restricted to authenticated users who have the `seller` role. Each seller can only write to the storage folder matching their own user ID.

### Supabase setup

The migration `supabase/migrations/20260811090000_create_product_image_storage.sql` creates/configures the bucket and its storage policies. Apply the project's Supabase migrations to the same Supabase project used by the application before testing local image uploads.

If you are using the Supabase CLI, run the normal database migration workflow for your project (for example, `supabase db push`) from the project root after linking the project.

## Troubleshooting

### `@/components/... could not be resolved`

This project defines the `@` alias to the `src` directory in `vite.config.js`. If the error appears after copying the project, remove the old dependency installation and reinstall:

```sh
# Windows PowerShell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue
npm install
npm run dev
```

### `styles.css?url` / CSS module resolution error

The root route imports `src/styles.css` normally so Vite/TanStack can process the stylesheet without relying on a `?url` module. If an older cached dependency tree still reports the previous error, remove `node_modules` and reinstall as shown above.

## Notes

The project archive intentionally does not include `node_modules`, build output, or editor/cache directories. Run `npm install` after extracting the archive.


## Recent updates

- Added a responsive mobile navigation menu using a hamburger button.
- Added footer attribution: **Developed by Raj Kumar Shukla**.
- Added footer links to the developer's GitHub profile and email contact.
- Product detail shipping text now uses Indian Rupees: **Free shipping over ₹6,000**.
- Added **Continue with Google** to both Sign in and Create account forms using Supabase Google OAuth.
- Seller dashboard product creation now supports persistent local image uploads through Supabase Storage, while retaining the image URL option.

### Google login setup

The Google button uses Supabase Auth's Google OAuth provider. For it to work in a deployed/local environment, enable the **Google provider** in the Supabase project's Authentication settings and configure the Google OAuth client credentials and redirect URLs there.

The application sends the current site origin as the OAuth redirect URL. Make sure the corresponding URL is allowed in the Supabase Auth URL configuration.

Google OAuth account creation does not collect the BuyNest Buyer/Seller role form fields because the user leaves the site for Google's authorization flow. The role shown in the UI therefore should not be treated as a role assignment for Google OAuth; configure any desired default role/provisioning in the Supabase database/auth workflow.

### Google login error handling

The Google sign-in flow now handles common Supabase OAuth configuration errors with user-friendly messages instead of exposing raw API errors. In particular, when the Google provider is disabled, the app explains that Google must be enabled under **Supabase → Authentication → Providers → Google**. Redirect configuration errors also receive a specific message.

These messages improve the user experience, but they do not enable Google OAuth automatically. The Google provider and its OAuth credentials must still be configured in the Supabase dashboard.


## Seller product image storage

Seller-uploaded product images are stored separately from the React application in **Supabase Storage**.

The upload flow is:

```text
Seller selects image
        ↓
BuyNest validates type and size
        ↓
Create product record
        ↓
Upload to Supabase Storage
        ↓
product-images/<seller-id>/<product-id>/<unique-file-name>
        ↓
Generate the public image URL
        ↓
Save the URL in products.image_url
        ↓
Storefront automatically reads products.image_url
```

Supported image types are JPG/JPEG, PNG, WEBP and GIF, with a 5 MB maximum.

The seller does not need to enter an image URL when uploading from their device. The URL is generated automatically and saved with the product. Product images remain available after the browser is closed because the files are stored in Supabase Storage.

### Required Supabase setup

The project includes a migration that creates the `product-images` bucket and its Storage policies:

`supabase/migrations/20260811220000_product_image_storage_final.sql`

Apply migrations with:

```sh
supabase db push
```

Alternatively, run the migration in the Supabase SQL Editor.

After applying it, verify that **Storage → Buckets** contains:

```text
product-images
```

The bucket is public for product-image viewing. Upload, update and delete operations are restricted to authenticated sellers and their own seller folder.

If the application reports **Bucket not found**, the storage migration has not yet been applied to the Supabase project connected to the application.


### Product image upload and `image_url` requirement

The `products.image_url` database column is required (`NOT NULL`). For a local image upload, BuyNest now generates the product UUID first, uploads the image to Supabase Storage, obtains the public image URL, and then inserts the product with that URL. If the database insert fails, the uploaded file is automatically removed to prevent orphaned storage files.

Before testing local image uploads, apply the included Supabase storage migration so the `product-images` bucket and seller storage policies exist:

```sh
supabase db push
```

If the migration is already applied, confirm that **Storage → product-images** exists in the Supabase dashboard.

## Supabase product-image storage setup

The seller image uploader uses the Supabase Storage bucket named `product-images`. The frontend uses only the Supabase URL and publishable key; a Supabase secret/service-role key must never be placed in the React/Vite `.env` file.

### Required one-time setup

1. In the Supabase Dashboard, open **SQL Editor** for the BuyNest project.
2. Run the migration `supabase/migrations/20260811220000_product_image_storage_final.sql`, or run `supabase db push` after linking the project.
3. Open **Storage → Buckets** and confirm that `product-images` exists and is public.
4. Confirm the Storage policies for viewing, uploading, updating, and deleting product images are present.
5. Restart the Vite development server after changing `.env` values.

The storage migration is idempotent for the bucket and replaces the named product-image policies, so it can safely be applied again if the bucket was missing.

### Expected frontend environment variables

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Do **not** add `SUPABASE_SECRET_KEY` or a service-role key to the frontend environment.

### Image upload behavior

A seller can choose a local JPG, PNG, WEBP, or GIF image up to 5 MB. BuyNest uploads it to:

```text
product-images/<seller-user-id>/<product-id>/<unique-file-name>
```

The resulting public URL is saved to `products.image_url`. The product is inserted only after the image URL exists, preventing the `image_url` NOT NULL error. If the database insert fails after upload, BuyNest attempts to remove the uploaded object to avoid orphaned files.

If Storage is not configured, the UI reports the specific setup action instead of silently failing.

