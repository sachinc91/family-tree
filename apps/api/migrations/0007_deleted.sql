-- UOW-15 (Vision Doc 5.2.2): a deleted person is kept, with their links, but hidden from every
-- screen, search and picker. deleted_at is the time they were deleted; NULL means not deleted.
ALTER TABLE people ADD COLUMN deleted_at TEXT;
