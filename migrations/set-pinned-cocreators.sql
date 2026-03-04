-- Script to pin two specific co-creators to positions 1 and 2
-- Replace the email addresses below with the actual co-creator emails

-- First co-creator (will appear in position 1)
UPDATE signatures
SET co_creator = TRUE, display_order = 1
WHERE email = 'first-cocreator@example.com';

-- Second co-creator (will appear in position 2)
UPDATE signatures
SET co_creator = TRUE, display_order = 2
WHERE email = 'second-cocreator@example.com';

-- Verify the changes
SELECT id, name, email, co_creator, display_order, verified_at, created_at
FROM signatures
WHERE co_creator = TRUE
ORDER BY display_order ASC NULLS LAST, created_at DESC;
