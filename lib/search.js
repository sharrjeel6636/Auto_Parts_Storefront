// Search works on one prepared text per item: every word typed must appear in it.
// public_text is for the website; search_text also has the shelf and the notes.
'use strict';

const sku = (id) => `P-${String(id).padStart(6, '0')}`;
const normalise = (value) => String(value).toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Rebuilds the search text of every item picked by `idsSql` (a list or a sub-query),
 * in a single statement, so renaming a brand with thousands of items stays quick.
 */
async function refreshSearch(db, idsSql, ...args) {
  await db.run(
    `UPDATE items SET public_text = s.shown, search_text = btrim(concat_ws(' ', s.shown, s.inner_only)) FROM (
       SELECT i.id, btrim(regexp_replace(lower(concat_ws(' ',
         'P-' || lpad(i.id::text, greatest(6, length(i.id::text)), '0'),
         p.name::text, regexp_replace(p.name::text, '[\\s-]+', '', 'g'), p.aliases, c.name::text, b.name::text, co.name::text,
         i.side, CASE WHEN i.side = 'center' THEN 'centre' END, i.position, i.unit, i.quality,
         i.part_number, regexp_replace(i.part_number, '[\\s-]+', '', 'g'),
         i.colour, CASE WHEN i.universal = 1 THEN 'universal' END,
         (SELECT string_agg(concat_ws(' ', mk.name::text, m.name::text), ' ' ORDER BY mk.name, m.name)
            FROM fitments f JOIN models m ON m.id = f.model_id JOIN companies mk ON mk.id = m.company_id
            WHERE f.item_id = i.id),
         (SELECT string_agg(DISTINCT y::text, ' ')
            FROM fitments f, generate_series(f.year_from, least(greatest(f.year_to, f.year_from), f.year_from + 60)) AS y
            WHERE f.item_id = i.id AND f.year_from > 0)
       )), '\\s+', ' ', 'g')) AS shown,
       btrim(regexp_replace(lower(concat_ws(' ', i.shelf, i.notes)), '\\s+', ' ', 'g')) AS inner_only
       FROM items i
       JOIN part_names p ON p.id = i.part_id JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = i.brand_id LEFT JOIN countries co ON co.id = i.country_id
       WHERE i.id IN (${idsSql})
     ) s WHERE items.id = s.id`, ...args);
}

/** LIKE patterns for each word typed (at most 8). */
function patterns(query) {
  return normalise(query || '').split(' ').filter(Boolean).slice(0, 8)
    .map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);
}

module.exports = { sku, refreshSearch, patterns };
