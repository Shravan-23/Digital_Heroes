-- Seed divisions & products after schema.sql
-- Profiles for admin/customer should be created via Auth signup,
-- then promote admin with:
--   update profiles set role = 'admin' where email = 'admin@digitalheroes.print';

insert into public.product_divisions (id, name, tagline, description, accent, sort_order, gallery_images)
values
  ('labels', 'Labels & Stickers', 'Die-cut, roll or sheet — sized to the job.', 'Vinyl, paper and specialty stocks with parameter-driven sizing.', '#FF5A1F', 1, '[]'),
  ('race', 'Race & Event Numbers', 'Variable data that actually fits the plate.', 'Bulk race plates with CSV merge and shrink-to-fit numbering.', '#1F6FEB', 2, '[]'),
  ('mtb', 'MTB Boards', 'Course boards built for weather and impact.', 'Large-format trail and event boards.', '#0F7B4B', 3, '[]'),
  ('stamps', 'Stamps', 'Custom rubber & self-inking marks.', 'Text and logo stamps with fixed imprint areas.', '#7C3AED', 4, '[]'),
  ('trophies', 'Trophies', 'Plates, columns and engraved awards.', 'Trophy plates and acrylic awards.', '#B45309', 5, '[]'),
  ('laser', 'Laser-cut Work', 'Precision cut paths from clean artwork.', 'Acrylic, wood and card laser jobs.', '#0E7490', 6, '[]')
on conflict (id) do nothing;

-- Products are also seeded from the Next.js catalogue for the demo data layer.
-- Mirror key products into Supabase when deploying for production persistence.
