-- VM-001 existing staff transition (SET-14, spec section 15.1; tasks T004). Data only, one statement, applied once by
-- `prisma migrate deploy` after the schema migration 20261202120000_staff_access_verified_contacts (analysis X2).
-- T005 runs this same file against freshly inserted pre-transition rows on the guarded test database.
--
-- What it does, and nothing else:
--   * existing emails stay as they are and stay unverified (email_verified_at is left null);
--   * each phone is normalised into phone_normalized, unverified, by the same rule as staffPhoneKey() in
--     api/src/lib/phone.ts: 10 digits get +91; a number written with + keeps its country code (8 to 15 digits, +91
--     needing 10 national digits); anything else gets no key (verification.md note U6);
--   * contact_review_required is set for a malformed email, a phone that cannot be normalised with certainty, and a
--     normalised phone shared by more than one account (AUD-15.5). Nothing is merged or reassigned.
-- Names, roles, passwords, sessions, revoked state, audit columns and history are not touched. No history is written.
UPDATE "staff_users" AS s
SET "phone_normalized" = c."phone_key",
    "contact_review_required" = s."contact_review_required" OR c."needs_review"
FROM (
  WITH compacted AS (
    SELECT "id", "email", "phone",
           regexp_replace(coalesce("phone", ''), '[[:space:].()-]', '', 'g') AS "compact"
    FROM "staff_users"
  ),
  keyed AS (
    SELECT "id", "email", "compact",
           CASE
             WHEN "compact" ~ '^[0-9]{10}$' THEN '+91' || "compact"
             WHEN "compact" ~ '^\+[0-9]{8,15}$' AND NOT ("compact" ~ '^\+91' AND length("compact") <> 13) THEN "compact"
             ELSE NULL
           END AS "phone_key"
    FROM compacted
  ),
  shared AS (
    SELECT "phone_key" FROM keyed WHERE "phone_key" IS NOT NULL GROUP BY "phone_key" HAVING count(*) > 1
  )
  SELECT k."id",
         k."phone_key",
         (
           (k."email" IS NOT NULL AND k."email" !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
           OR (k."compact" <> '' AND k."phone_key" IS NULL)
           OR k."phone_key" IN (SELECT "phone_key" FROM shared)
         ) AS "needs_review"
  FROM keyed k
) AS c
WHERE s."id" = c."id";
