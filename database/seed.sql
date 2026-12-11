-- ============================================================================
-- Carefree Cove Resort - Initial Seed Data
-- Accounts:
--   Admin:     admin@gmail.com     / admin123
--   Secretary: secretary@gmail.com / secretary123
--   (Customer accounts are registered by guests via /register)
-- ============================================================================

USE resort_reservation_db;

-- 1. Roles
INSERT INTO roles (id, name, description) VALUES
  (1, 'admin', 'Full system administrator controlling users, settings, reports, accommodations, reservations, and payments'),
  (2, 'secretary', 'Resort front-desk secretary managing reservations, payment verification, cash reservation fees, and guest records'),
  (3, 'customer', 'Registered resort guest able to browse, book, submit GCash/PayMaya proofs, and manage own bookings');

-- 2. Users (Admin & Secretary only; customer accounts are created via Register)
INSERT INTO users (id, role_id, full_name, email, password_hash, phone, is_active) VALUES
  (1, 1, 'Khare Vaniz Rosal (Admin)', 'admin@gmail.com', '$2a$10$Kcnxl5mdWqWC8w7GvMqS5O/qmM6ILfeCFpMTZf68pBxbAUhzsyqpy', '09649918494', 1),
  (2, 2, 'Resort Front-Desk Secretary', 'secretary@gmail.com', '$2a$10$bBzYw/ESgwpyLNWOFWRCjOoxCzXHdLvXhQAt3RF5JRfIulOMesgDe', '09649918494', 1);

-- 3. Accommodations (Affordable options: Single, Couple, Family, Cottage, Function Hall, VIP)
INSERT INTO accommodations (
  id, name, slug, category, short_description, description,
  max_guests, total_units, price_per_night, size_sqm, bed_configuration, is_featured, status
) VALUES
  (
    1,
    'Carefree Single Room',
    'carefree-single-room',
    'Single Room',
    'Budget-friendly private air-conditioned room ideal for solo travelers.',
    'Clean, breezy, and comfortable solo room near our garden walkway. Equipped with air conditioning, crisp linens, private bathroom, Wi-Fi, and easy access to the main pool.',
    1, 6, 850.00, 20, '1 Single Bed', 1, 'Available'
  ),
  (
    2,
    'Cozy Couple Room',
    'cozy-couple-room',
    'Couple Room',
    'Affordable and relaxing retreat made for two with garden terrace access.',
    'Perfect for couples wanting a peaceful weekend in Bacolod without breaking the bank. Features a comfortable queen bed, smart TV, air conditioning, hot/cold shower, and shaded outdoor seating.',
    2, 6, 1350.00, 26, '1 Queen Bed', 1, 'Available'
  ),
  (
    3,
    'Family Barkada Room',
    'family-barkada-room',
    'Family Room',
    'Spacious air-conditioned room suited for families and small groups up to 6 guests.',
    'Designed for family bonding and barkada getaways, complete with multiple beds, dining nook, mini refrigerator, private bath, and complimentary pool access for everyone.',
    6, 4, 2600.00, 42, '2 Queen Beds + 2 Single Beds', 1, 'Available'
  ),
  (
    4,
    'Poolside Nipa Cottage',
    'poolside-nipa-cottage',
    'Cottage',
    'Breezy open-air nipa cottage right beside the swimming pool and grilling area.',
    'Ideal for day outings or overnight barkada gatherings! Features native bamboo seating, dining table for up to 10 guests, electric fan, power outlets, and steps-away pool access.',
    10, 8, 1200.00, 28, 'Open Cottage Seating', 1, 'Available'
  ),
  (
    5,
    'Carefree VIP Suite',
    'carefree-vip-suite',
    'VIP',
    'Upgraded VIP suite with lounge area, balcony view, and priority amenities.',
    'Our premier affordable VIP stay offering extra space, cozy sofa lounge, king-sized bed, mini-bar fridge, private balcony overlooking the cove pool, and complimentary breakfast for two.',
    8, 2, 3800.00, 62, '1 King Bed + 2 Double Beds', 1, 'Available'
  ),
  (
    6,
    'Grand Barkada Function Hall',
    'grand-barkada-function-hall',
    'Function Hall',
    'Spacious events & group hall accommodating 15 up to 60 persons for reunions & team outings.',
    'Built for birthdays, family reunions, church retreats, company team-buildings, and large group outings of 15+ guests. Includes tables, chairs, sound system hookup, air conditioning, and full resort grounds access.',
    60, 1, 7500.00, 160, 'Banquet & Group Setup (15–60 pax)', 1, 'Available'
  );

-- 4. Accommodation Images
INSERT INTO accommodation_images (accommodation_id, image_url, caption, is_primary, sort_order) VALUES
  (1, 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80', 'Carefree Single Room', 1, 1),
  (2, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', 'Cozy Couple Room', 1, 1),
  (3, 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80', 'Family Barkada Room', 1, 1),
  (4, 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80', 'Poolside Nipa Cottage', 1, 1),
  (5, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', 'Carefree VIP Suite', 1, 1),
  (6, 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80', 'Grand Barkada Function Hall', 1, 1);

-- 5. Amenities
INSERT INTO amenities (id, name, icon, category) VALUES
  (1, 'Free Wi-Fi', 'Wifi', 'Connectivity'),
  (2, 'Swimming Pool Access', 'Waves', 'Pool'),
  (3, 'Air Conditioning', 'Wind', 'Comfort'),
  (4, 'Private Bathroom', 'Bath', 'Bath'),
  (5, 'Parking Space', 'Car', 'Facility'),
  (6, 'Grilling / Picnic Area', 'Flame', 'Outdoor'),
  (7, 'Sound System Ready', 'Music', 'Events'),
  (8, 'TV & Entertainment', 'Tv', 'Comfort'),
  (9, 'Mini Refrigerator', 'Snowflake', 'Dining'),
  (10, 'Balcony / Terrace', 'Sun', 'Outdoor'),
  (11, 'Billiard Station (Open for All Guests)', 'CircleDot', 'Recreation'),
  (12, 'White Sand Volleyball Court', 'Trophy', 'Recreation');

-- 6. Accommodation Amenities Mapping
INSERT INTO accommodation_amenities (accommodation_id, amenity_id) VALUES
  (1, 1), (1, 2), (1, 3), (1, 4), (1, 5),
  (2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 8), (2, 10),
  (3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 8), (3, 9),
  (4, 2), (4, 5), (4, 6),
  (5, 1), (5, 2), (5, 3), (5, 4), (5, 5), (5, 8), (5, 9), (5, 10),
  (6, 1), (6, 2), (6, 3), (6, 5), (6, 6), (6, 7),
  (1, 11), (1, 12),
  (2, 11), (2, 12),
  (3, 11), (3, 12),
  (4, 11), (4, 12),
  (5, 11), (5, 12),
  (6, 11), (6, 12);

-- 7. System Settings (Carefree Cove Resort, Bacolod City, PHP, GCash & PayMaya)
INSERT INTO system_settings (setting_key, setting_value, setting_group, updated_by) VALUES
  ('resort_name', 'Carefree Cove Resort', 'general', 1),
  ('resort_tagline', 'Affordable Island-Style Getaways & Gatherings in Bacolod City', 'general', 1),
  ('resort_email', 'kvaniz1234@gmail.com', 'contact', 1),
  ('resort_phone', '09649918494', 'contact', 1),
  ('resort_address', 'Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental, 6100, Philippines', 'contact', 1),
  ('social_facebook', 'Carefree Cove Resort', 'contact', 1),
  ('social_instagram', 'Carefree Cove Resort', 'contact', 1),
  ('check_in_time', '14:00', 'policies', 1),
  ('check_out_time', '12:00', 'policies', 1),
  ('cancellation_policy', 'Cancellations must be requested at least 48 hours before check-in. Reservation fees are non-refundable for no-shows.', 'policies', 1),
  ('reservation_policy', 'A 30% reservation fee is required to confirm all bookings—including guests who choose to pay the remaining balance in Cash upon arrival.', 'policies', 1),
  ('currency_code', 'PHP', 'payment', 1),
  ('currency_symbol', '₱', 'payment', 1),
  ('reservation_fee_percent', '30', 'payment', 1),
  ('gcash_number', '09649918494', 'payment', 1),
  ('gcash_name', 'Khare Vaniz Rosal', 'payment', 1),
  ('paymaya_number', '09649918494', 'payment', 1),
  ('paymaya_name', 'Khare Vaniz Rosal', 'payment', 1),
  ('cash_payment_note', 'Cash is accepted at the resort desk, but a 30% reservation fee must be settled first via GCash, PayMaya, or advance desk payment to lock in your dates.', 'payment', 1),
  ('enable_online_payment_sandbox', 'false', 'payment', 1);
