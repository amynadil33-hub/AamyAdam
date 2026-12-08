-- Aamyadam starter data. Safe to run more than once.
-- Only real, verifiable content is seeded: shop categories and Aamy's public
-- YouTube lessons. Products, courses, prices, class dates and bank details are
-- added by Aamy in /admin.

insert into public.product_categories (slug, name, position) values
  ('hoop-art', 'Hoop art', 1),
  ('home-linen', 'Home linen', 2),
  ('wearables', 'Wearables', 3),
  ('kits-supplies', 'Kits & supplies', 4)
on conflict (slug) do nothing;

insert into public.tutorials (title, youtube_id, topic, description, position, featured)
select * from (values
  ('How to Embroider a Rose on a Normal Sewing Machine', 'ijOlryk2wss', 'Roses',
    'Build a full rose with straight stitch and zigzag on a regular machine.', 1, true),
  ('Stunning Leaf Embroidery Designs: A Step-by-Step Guide', 'TmhWG9ALrBs', 'Leaves',
    'Shape veins and edges for leaves that look hand-stitched.', 2, false),
  ('Border Embroidery with a Regular Sewing Machine', 'wB2jB7Vhz_U', 'Borders',
    'A decorative border built from straight and zigzag stitches.', 3, false),
  ('Hibiscus Embroidery with a Regular Sewing Machine', 'VhCImu6J3A8', 'Flowers',
    'The Maldivian hibiscus, stitched free-motion.', 4, false),
  ('Sewing Machine Embroidery for Beginners | Floral Design', 'yAvVUSMr1Qg', 'Beginners',
    'A gentle first project if you have never tried free-motion embroidery.', 5, false),
  ('Presser Foot vs No Foot for Machine Embroidery', 'sf15uclpzi8', 'Machine setup',
    'Which setup to use, and why it matters for control.', 6, false)
) as t(title, youtube_id, topic, description, position, featured)
where not exists (select 1 from public.tutorials existing where existing.youtube_id = t.youtube_id);
