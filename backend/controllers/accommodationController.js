const { pool } = require('../config/db');
const { fileToStoredUrl } = require('../config/upload');
const accommodationModel = require('../models/accommodationModel');
const availabilityService = require('../services/availabilityService');

function slugify(name) {
  return `${name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}-${Date.now().toString().slice(-4)}`;
}

async function listPublic(req, res, next) {
  try {
    const { category, guests, featured, search, checkIn, checkOut } = req.query;
    const includeInactive = req.query.includeInactive === 'true' && req.user && ['admin', 'secretary'].includes(req.user.role);

    let items = await accommodationModel.listAll({
      category,
      guests,
      featured: featured === 'true',
      includeInactive,
      search,
    });

    if (checkIn && checkOut) {
      availabilityService.parseAndValidateDates(checkIn, checkOut);
      const checked = await Promise.all(
        items.map(async (item) => {
          const check = await availabilityService.checkAccommodationAvailability({
            accommodationId: item.id,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            numGuests: guests || 1,
          });
          return {
            ...item,
            availability: {
              available: check.available,
              availableUnits: check.availableUnits,
              nights: check.nights,
              estimatedTotal: check.totalCost,
              reason: check.reason,
            },
          };
        })
      );
      items = checked;
    }

    res.json({ success: true, accommodations: items });
  } catch (error) {
    next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const accommodation = await accommodationModel.findByIdOrSlug(req.params.idOrSlug);
    if (!accommodation) {
      return res.status(404).json({ success: false, message: 'Accommodation not found.' });
    }

    const [reviews] = await pool.query(
      `SELECT rv.id, rv.rating, rv.title, rv.comment, rv.created_at, c.full_name AS customer_name
       FROM reviews rv
       INNER JOIN customers c ON rv.customer_id = c.id
       WHERE rv.accommodation_id = ? AND rv.is_approved = 1
       ORDER BY rv.created_at DESC`,
      [accommodation.id]
    );

    res.json({ success: true, accommodation: { ...accommodation, reviews } });
  } catch (error) {
    next(error);
  }
}

async function checkAvailability(req, res, next) {
  try {
    const { checkIn, checkOut, units = 1, guests = 1 } = req.query;
    if (!checkIn || !checkOut) {
      return res.status(400).json({ success: false, message: 'checkIn and checkOut query parameters are required.' });
    }

    const result = await availabilityService.checkAccommodationAvailability({
      accommodationId: Number(req.params.id),
      checkInDate: checkIn,
      checkOutDate: checkOut,
      unitsRequested: Number(units),
      numGuests: Number(guests),
    });

    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

async function getAvailabilityCalendar(req, res, next) {
  try {
    const data = await availabilityService.getMonthlyCalendar(Number(req.params.id), req.query.month);
    res.json({ success: true, calendar: data });
  } catch (error) {
    next(error);
  }
}

async function listAmenities(_req, res, next) {
  try {
    const amenities = await accommodationModel.listAmenities();
    res.json({ success: true, amenities });
  } catch (error) {
    next(error);
  }
}

async function createAccommodation(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const {
      name,
      category,
      shortDescription,
      description,
      maxGuests,
      totalUnits,
      pricePerNight,
      sizeSqm,
      bedConfiguration,
      isFeatured,
      status,
      amenityIds = [],
      imageUrl,
    } = req.body;

    await connection.beginTransaction();

    const [insertRes] = await connection.query(
      `INSERT INTO accommodations
       (name, slug, category, short_description, description, max_guests, total_units, price_per_night, size_sqm, bed_configuration, is_featured, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        slugify(name),
        category,
        shortDescription.trim(),
        description.trim(),
        Number(maxGuests),
        Number(totalUnits),
        Number(pricePerNight),
        sizeSqm ? Number(sizeSqm) : null,
        bedConfiguration || null,
        isFeatured ? 1 : 0,
        status || 'Available',
      ]
    );
    const accommodationId = insertRes.insertId;

    if (Array.isArray(amenityIds) && amenityIds.length) {
      const pairs = amenityIds.map((amId) => [accommodationId, Number(amId)]);
      await connection.query(
        'INSERT INTO accommodation_amenities (accommodation_id, amenity_id) VALUES ?',
        [pairs]
      );
    }

    if (imageUrl && imageUrl.trim()) {
      await connection.query(
        `INSERT INTO accommodation_images (accommodation_id, image_url, caption, is_primary, sort_order)
         VALUES (?, ?, ?, 1, 1)`,
        [accommodationId, imageUrl.trim(), name.trim()]
      );
    }

    await connection.commit();
    const created = await accommodationModel.findByIdOrSlug(accommodationId);
    res.status(201).json({ success: true, message: 'Accommodation created.', accommodation: created });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function updateAccommodation(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const existing = await accommodationModel.findByIdOrSlug(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Accommodation not found.' });
    }

    const {
      name,
      category,
      shortDescription,
      description,
      maxGuests,
      totalUnits,
      pricePerNight,
      sizeSqm,
      bedConfiguration,
      isFeatured,
      status,
      amenityIds,
    } = req.body;

    await connection.beginTransaction();

    await connection.query(
      `UPDATE accommodations
       SET name = ?, category = ?, short_description = ?, description = ?,
           max_guests = ?, total_units = ?, price_per_night = ?,
           size_sqm = ?, bed_configuration = ?, is_featured = ?, status = ?
       WHERE id = ?`,
      [
        name ?? existing.name,
        category ?? existing.category,
        shortDescription ?? existing.short_description,
        description ?? existing.description,
        maxGuests !== undefined ? Number(maxGuests) : existing.max_guests,
        totalUnits !== undefined ? Number(totalUnits) : existing.total_units,
        pricePerNight !== undefined ? Number(pricePerNight) : existing.price_per_night,
        sizeSqm !== undefined ? (sizeSqm ? Number(sizeSqm) : null) : existing.size_sqm,
        bedConfiguration !== undefined ? bedConfiguration : existing.bed_configuration,
        isFeatured !== undefined ? (isFeatured ? 1 : 0) : existing.is_featured,
        status ?? existing.status,
        id,
      ]
    );

    if (Array.isArray(amenityIds)) {
      await connection.query('DELETE FROM accommodation_amenities WHERE accommodation_id = ?', [id]);
      if (amenityIds.length) {
        const pairs = amenityIds.map((amId) => [id, Number(amId)]);
        await connection.query(
          'INSERT INTO accommodation_amenities (accommodation_id, amenity_id) VALUES ?',
          [pairs]
        );
      }
    }

    await connection.commit();
    const updated = await accommodationModel.findByIdOrSlug(id);
    res.json({ success: true, message: 'Accommodation updated.', accommodation: updated });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
}

async function deleteAccommodation(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [[linked]] = await pool.query(
      'SELECT COUNT(*) AS cnt FROM reservation_details WHERE accommodation_id = ?',
      [id]
    );

    if (linked.cnt > 0) {
      await pool.query("UPDATE accommodations SET status = 'Inactive' WHERE id = ?", [id]);
      return res.json({
        success: true,
        message: 'Accommodation has reservation history and was marked Inactive instead of deleted.',
      });
    }

    const [result] = await pool.query('DELETE FROM accommodations WHERE id = ?', [id]);
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Accommodation not found.' });
    }
    res.json({ success: true, message: 'Accommodation deleted.' });
  } catch (error) {
    next(error);
  }
}

async function uploadImages(req, res, next) {
  try {
    const id = Number(req.params.id);
    const acc = await accommodationModel.findByIdOrSlug(id);
    if (!acc) {
      return res.status(404).json({ success: false, message: 'Accommodation not found.' });
    }

    const files = req.files || [];
    const externalUrl = req.body.imageUrl;
    const isPrimaryFlag = req.body.isPrimary === 'true' || req.body.isPrimary === true;

    if (!files.length && !externalUrl) {
      return res.status(400).json({ success: false, message: 'Please provide at least one image file or imageUrl.' });
    }

    if (isPrimaryFlag) {
      await pool.query('UPDATE accommodation_images SET is_primary = 0 WHERE accommodation_id = ?', [id]);
    }

    const hasExistingPrimary = acc.images.some((img) => img.is_primary);
    let order = acc.images.length + 1;

    for (let i = 0; i < files.length; i += 1) {
      const url = fileToStoredUrl(files[i], 'accommodations');
      const primary = isPrimaryFlag ? i === 0 : !hasExistingPrimary && i === 0;
      await pool.query(
        `INSERT INTO accommodation_images (accommodation_id, image_url, caption, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [id, url, req.body.caption || acc.name, primary ? 1 : 0, order++]
      );
    }

    if (externalUrl && externalUrl.trim()) {
      const primary = isPrimaryFlag ? files.length === 0 : !hasExistingPrimary && files.length === 0;
      await pool.query(
        `INSERT INTO accommodation_images (accommodation_id, image_url, caption, is_primary, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [id, externalUrl.trim(), req.body.caption || acc.name, primary ? 1 : 0, order++]
      );
    }

    const updated = await accommodationModel.findByIdOrSlug(id);
    res.status(201).json({ success: true, message: 'Images added.', accommodation: updated });
  } catch (error) {
    next(error);
  }
}

async function deleteImage(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM accommodation_images WHERE id = ?', [
      Number(req.params.imageId),
    ]);
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }
    res.json({ success: true, message: 'Image removed.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPublic,
  getOne,
  checkAvailability,
  getAvailabilityCalendar,
  listAmenities,
  createAccommodation,
  updateAccommodation,
  deleteAccommodation,
  uploadImages,
  deleteImage,
};
