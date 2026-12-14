-- 1 once the admin has looked at the spelling; 0 while it is only the converter's guess.
ALTER TABLE name_words ADD COLUMN checked INTEGER NOT NULL DEFAULT 0;
