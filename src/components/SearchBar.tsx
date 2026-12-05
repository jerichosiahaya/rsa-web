import Link from "next/link";
import { Button } from "./Button";
import { Icon } from "./Icon";

const PRESETS = [
  { days: "-1", label: "Kemarin" },
  { days: "0", label: "Hari ini" },
  { days: "1", label: "Besok" },
  { days: "2", label: "Lusa" },
  { days: "7", label: "Seminggu lagi" },
];

/** M3 search bar (GET form) with a visible search button and optional day presets. */
export function SearchBar({
  tab,
  q,
  days,
  showDays = false,
  basePath,
  placeholder = "Nama, telepon, no polisi, atau no rangka",
}: {
  tab?: string;
  q?: string;
  days?: string;
  showDays?: boolean;
  basePath: string;
  placeholder?: string;
}) {
  return (
    <>
      <form className="toolbar" method="get" role="search">
        {tab && <input type="hidden" name="tab" value={tab} />}
        {showDays && days !== undefined && <input type="hidden" name="days" value={days} />}
        <label className="search-bar">
          <Icon name="search" />
          <span className="sr-only">Cari</span>
          <input type="search" name="q" defaultValue={q} placeholder={placeholder} />
        </label>
        <Button type="submit" variant="tonal">
          Cari
        </Button>
        {q && (
          <Button variant="text" href={`${basePath}?tab=${tab ?? ""}${showDays && days ? `&days=${days}` : ""}`}>
            Hapus pencarian
          </Button>
        )}
      </form>
      {showDays && (
        <div className="chip-set" role="group" aria-label="Pilih tanggal jatuh tempo">
          <span className="chip-set-label">Jatuh tempo:</span>
          {PRESETS.map((p) => (
            <Link
              key={p.days}
              href={`${basePath}?tab=${tab}&days=${p.days}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className="chip state"
              aria-current={days === p.days ? "true" : undefined}
            >
              {days === p.days && <Icon name="check_circle" />}
              {p.label}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
