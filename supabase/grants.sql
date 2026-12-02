-- Fix API access after schema create (run once in SQL Editor)

grant usage on schema public to anon, authenticated, service_role;

grant select on public.product_divisions to anon, authenticated, service_role;
grant select on public.products to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

-- Ensure seed divisions exist
insert into public.product_divisions (id, name, tagline, description, accent, sort_order, gallery_images)
values
  ('labels', 'Labels & Stickers', 'Die-cut, roll or sheet — sized to the job.', 'Vinyl, paper and specialty stocks with parameter-driven sizing.', '#FF5A1F', 1, '[]'),
  ('race', 'Race & Event Numbers', 'Variable data that actually fits the plate.', 'Bulk race plates with CSV merge and shrink-to-fit numbering.', '#1F6FEB', 2, '[]'),
  ('mtb', 'MTB Boards', 'Course boards built for weather and impact.', 'Large-format trail and event boards.', '#0F7B4B', 3, '[]'),
  ('stamps', 'Stamps', 'Custom rubber & self-inking marks.', 'Text and logo stamps with fixed imprint areas.', '#7C3AED', 4, '[]'),
  ('trophies', 'Trophies', 'Plates, columns and engraved awards.', 'Trophy plates and acrylic awards.', '#B45309', 5, '[]'),
  ('laser', 'Laser-cut Work', 'Precision cut paths from clean artwork.', 'Acrylic, wood and card laser jobs.', '#0E7490', 6, '[]')
on conflict (id) do nothing;
