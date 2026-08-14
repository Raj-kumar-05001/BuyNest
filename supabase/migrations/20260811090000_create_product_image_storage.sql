-- Persistent product-image storage for seller uploads.
-- The bucket is public so product images can be rendered directly by storefront pages.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[];

-- Anyone can view product images because the bucket is public.
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
on storage.objects
for select
to public
using (bucket_id = 'product-images');

-- Sellers can upload only inside a folder named with their own auth user id.
drop policy if exists "Sellers can upload product images" on storage.objects;
create policy "Sellers can upload product images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Sellers can replace/update only their own uploaded product images.
drop policy if exists "Sellers can update product images" on storage.objects;
create policy "Sellers can update product images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Sellers can delete only their own uploaded product images.
drop policy if exists "Sellers can delete product images" on storage.objects;
create policy "Sellers can delete product images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
);
