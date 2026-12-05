# Legacy data (PHP version)

SQL dumps from the original PHP app, in the old schema (`pelanggan`, `mobil`,
`detail_servis`, `riwayat`). They are not used by the app directly. Load one
into a separate database and copy it into the new schema with
`npm run db:import-legacy` (see the main README).

`db.sql` is the most complete dump. Its `pelanggan.id` is not AUTO_INCREMENT;
that does not matter for the import.
