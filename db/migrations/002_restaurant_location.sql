-- 08A Part D: restaurant location for the customer "Directions" link.
-- All three columns are optional; the menu hides the button when unset.

ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS address   text;
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS latitude  numeric(9,6);
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS longitude numeric(9,6);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_latitude_range'
  ) THEN
    ALTER TABLE restaurants
      ADD CONSTRAINT restaurants_latitude_range
      CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_longitude_range'
  ) THEN
    ALTER TABLE restaurants
      ADD CONSTRAINT restaurants_longitude_range
      CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurants_coordinates_together'
  ) THEN
    ALTER TABLE restaurants
      ADD CONSTRAINT restaurants_coordinates_together
      CHECK ((latitude IS NULL) = (longitude IS NULL));
  END IF;
END
$$;
