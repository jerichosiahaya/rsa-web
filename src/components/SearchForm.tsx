/** GET form that keeps the current tab and filters the list server-side. */
export function SearchForm({
  tab,
  q,
  days,
  showDays = false,
}: {
  tab: string;
  q?: string;
  days?: string;
  showDays?: boolean;
}) {
  return (
    <form className="search" method="get">
      <input type="hidden" name="tab" value={tab} />
      <input type="search" name="q" defaultValue={q} placeholder="Cari nama, telepon, no polisi, no rangka" aria-label="Cari" />
      {showDays && (
        <input
          type="number"
          name="days"
          defaultValue={days}
          placeholder="Sisa hari (due)"
          aria-label="Sisa hari"
          title="Besok = 1, kemarin = -1, seminggu ke depan = 7"
        />
      )}
      <button type="submit" className="btn">
        Cari
      </button>
    </form>
  );
}
