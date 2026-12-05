-- The original dump (db/db.sql) defines pelanggan.id without AUTO_INCREMENT,
-- so inserting a new customer without an explicit id fails under strict SQL mode.
-- Run once against an existing database after importing db/db.sql.
ALTER TABLE `pelanggan` MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;
