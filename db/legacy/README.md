# Legacy data (PHP version)

Put SQL dumps from the original PHP app here, in the old schema (`pelanggan`,
`mobil`, `detail_servis`, `riwayat`), then copy them into the new schema with
`npm run db:import-legacy` (see the main README).

The dumps contain real customer data, so they are **not** kept in git:
`*.sql` and `*.csv` in this folder are ignored. Get them from the old server
or a backup, and never commit them.
