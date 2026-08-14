-- BuyNest persistent product image storage.
-- Run with `supabase db push` or apply this migration in the Supabase SQL editor.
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

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
on storage.objects for select
to public
using (bucket_id = 'product-images');

drop policy if exists "Sellers can upload product images" on storage.objects;
create policy "Sellers can upload product images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Sellers can update product images" on storage.objects;
create policy "Sellers can update product images"
on storage.objects for update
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

drop policy if exists "Sellers can delete product images" on storage.objects;
create policy "Sellers can delete product images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'product-images'
  and public.has_role(auth.uid(), 'seller')
  and (storage.foldername(name))[1] = auth.uid()::text
);
