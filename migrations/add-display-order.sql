-- Migration: Add display_order column for pinning specific signatures
-- This allows precise control over ordering for co-creators

-- Add display_order column (NULL for most signatures, specific numbers for pinned ones)
ALTER TABLE signatures
ADD COLUMN display_order INTEGER DEFAULT NULL;

-- Create index for efficient sorting
CREATE INDEX idx_signatures_display_order ON signatures(display_order) WHERE display_order IS NOT NULL;

-- Example: Set display order for the two co-creators you want pinned
-- UPDATE signatures SET co_creator = TRUE, display_order = 1 WHERE email = 'first-cocreator@example.com';
-- UPDATE signatures SET co_creator = TRUE, display_order = 2 WHERE email = 'second-cocreator@example.com';

-- Note: Run the UPDATE commands above with the actual email addresses
