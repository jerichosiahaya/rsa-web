import { Icon } from "./Icon";
import { TextField } from "./TextField";

/** M3 search bar (GET form). Keeps the current tab; optional due-days filter. */
export function SearchBar({
  tab,
  q,
  days,
  showDays = false,
  placeholder = "Cari nama, telepon, no polisi, no rangka",
}: {
  tab?: string;
  q?: string;
  days?: string;
  showDays?: boolean;
  placeholder?: string;
}) {
  return (
    <form className="toolbar" method="get" role="search">
      {tab && <input type="hidden" name="tab" value={tab} />}
      <label className="search-bar">
        <Icon name="search" />
        <span className="sr-only">Cari</span>
        <input type="search" name="q" defaultValue={q} placeholder={placeholder} />
        <button type="submit" className="icon-btn state" aria-label="Cari" title="Cari">
          <Icon name="chevron_right" />
        </button>
      </label>
      {showDays && (
        <div style={{ width: 200 }}>
          <TextField
            label="Sisa hari (due)"
            name="days"
            type="number"
            defaultValue={days}
            supporting="Besok = 1, kemarin = -1"
          />
        </div>
      )}
    </form>
  );
}
