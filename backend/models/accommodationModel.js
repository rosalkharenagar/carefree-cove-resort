const { pool } = require('../config/db');

async function attachRelations(accommodations) {
  if (!accommodations.length) return [];
  const ids = accommodations.map((a) => a.id);

  const [images] = await pool.query(
    `SELECT id, accommodation_id, image_url, caption, is_primary, sort_order
     FROM accommodation_images
     WHERE accommodation_id IN (?)
     ORDER BY is_primary DESC, sort_order ASC, id ASC`,
    [ids]
  );

  const [amenities] = await pool.query(
    `SELECT aa.accommodation_id, am.id, am.name, am.icon, am.category
     FROM accommodation_amenities aa
     INNER JOIN amenities am ON aa.amenity_id = am.id
     WHERE aa.accommodation_id IN (?)
     ORDER BY am.name ASC`,
    [ids]
  );

  const imageMap = new Map();
  for (const img of images) {
    if (!imageMap.has(img.accommodation_id)) imageMap.set(img.accommodation_id, []);
    imageMap.get(img.accommodation_id).push(img);
  }

  const amenityMap = new Map();
  for (const am of amenities) {
    if (!amenityMap.has(am.accommodation_id)) amenityMap.set(am.accommodation_id, []);
    amenityMap.get(am.accommodation_id).push(am);
  }

  return accommodations.map((acc) => {
    const accImages = imageMap.get(acc.id) || [];
    return {
      ...acc,
      price_per_night: Number(acc.price_per_night),
      images: accImages,
      primary_image: accImages[0]?.image_url || null,
      amenities: amenityMap.get(acc.id) || [],
    };
  });
}

async function listAll({ category, guests, featured, includeInactive = false, search } = {}) {
  const conditions = [];
  const params = [];

  if (!includeInactive) {
    conditions.push("a.status = 'Available'");
  }
  if (category && category !== 'All') {
    conditions.push('a.category = ?');
    params.push(category);
  }
  if (guests) {
    conditions.push('a.max_guests >= ?');
    params.push(Number(guests));
  }
  if (featured) {
    conditions.push('a.is_featured = 1');
  }
  if (search) {
    conditions.push('(a.name LIKE ? OR a.short_description LIKE ? OR a.category LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT a.* FROM accommodations a ${whereClause} ORDER BY a.is_featured DESC, a.price_per_night ASC`,
    params
  );

  return attachRelations(rows);
}

async function findByIdOrSlug(idOrSlug) {
  const isNumeric = /^\d+$/.test(String(idOrSlug));
  const [rows] = await pool.query(
    `SELECT * FROM accommodations WHERE ${isNumeric ? 'id = ?' : 'slug = ?'} LIMIT 1`,
    [idOrSlug]
  );
  if (!rows.length) return null;
  const enriched = await attachRelations(rows);
  return enriched[0];
}

async function listAmenities() {
  const [rows] = await pool.query('SELECT id, name, icon, category FROM amenities ORDER BY category, name');
  return rows;
}

module.exports = {
  listAll,
  findByIdOrSlug,
  listAmenities,
  attachRelations,
};
