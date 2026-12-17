'use client';

import { useMemo, useState } from 'react';

/** Entrée minimale envoyée au client : pays, lancement, fin. */
export interface ChartAts {
  c: string;
  l: string | null;
  e: string | null;
}

export interface ChartCountry {
  code: string;
  name: string;
  count: number;
}

interface Props {
  entries: ChartAts[];
  months: string[];
  countries: ChartCountry[];
  anglophone: string[];
  locale: 'fr' | 'en';
}

type Mode = 'stock' | 'new';

const T = {
  fr: {
    zones: { FR: 'France', ANGLO: 'Pays anglophones', WORLD: 'Monde' },
    otherCountry: 'Autre pays…',
    stock: 'ATS actifs',
    new: 'Nouveaux ATS',
    stockHeadline: 'ATS actifs sur le marché',
    newHeadline: 'ATS lancés',
    since: 'depuis janvier 2020',
    month: 'Mois',
    precise: 'mois connu',
    yearOnly: 'année seule (placée en janvier)',
    undated: (n: number) =>
      n === 0 ? '' : `${n} ATS de cette zone n'ont pas de date de lancement connue : ils ne sont pas comptés dans le graphique.`,
    yearNote:
      "Quand seule l'année de lancement est connue, l'ATS est compté à partir de janvier de cette année-là.",
    table: 'Voir les données du graphique',
    total: 'Total',
  },
  en: {
    zones: { FR: 'France', ANGLO: 'English-speaking countries', WORLD: 'World' },
    otherCountry: 'Other country…',
    stock: 'Active ATS',
    new: 'New ATS',
    stockHeadline: 'ATS active on the market',
    newHeadline: 'ATS launched',
    since: 'since January 2020',
    month: 'Month',
    precise: 'known month',
    yearOnly: 'year only (placed in January)',
    undated: (n: number) =>
      n === 0 ? '' : `${n} ATS in this area have no known launch date and are not counted in the chart.`,
    yearNote: 'When only the launch year is known, the ATS is counted from January of that year.',
    table: 'Show chart data',
    total: 'Total',
  },
};

function toMonth(d: string): string {
  return d.length === 4 ? `${d}-01` : d.slice(0, 7);
}

function niceMax(v: number): number {
  if (v <= 5) return 5;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  for (const s of [1, 2, 2.5, 5, 10]) {
    if (s * pow >= v) return s * pow;
  }
  return 10 * pow;
}

function monthLabel(m: string, locale: string): string {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function MarcheAtsChart({ entries, months, countries, anglophone, locale }: Props) {
  const t = T[locale];
  const [zone, setZone] = useState<string>('FR');
  const [mode, setMode] = useState<Mode>('stock');
  const [hover, setHover] = useState<number | null>(null);

  const anglo = useMemo(() => new Set(anglophone), [anglophone]);

  const inZone = (c: string) =>
    zone === 'WORLD' ? true : zone === 'ANGLO' ? anglo.has(c) : c === zone;

  const { series, undated } = useMemo(() => {
    const zoneEntries = entries.filter((x) => inZone(x.c));
    const dated = zoneEntries.filter((x) => x.l);
    const undatedCount = zoneEntries.length - dated.length;
    const s = months.map((m) => {
      if (mode === 'stock') {
        const n = dated.filter((x) => toMonth(x.l!) <= m && (!x.e || toMonth(x.e) > m)).length;
        return { m, a: n, b: 0 };
      }
      const a = dated.filter((x) => x.l!.length === 7 && x.l === m).length;
      const b = dated.filter((x) => x.l!.length === 4 && `${x.l}-01` === m).length;
      return { m, a, b };
    });
    return { series: s, undated: undatedCount };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, months, zone, mode, anglo]);

  const max = niceMax(Math.max(1, ...series.map((s) => s.a + s.b)));
  const last = series[series.length - 1];
  const first = series[0];
  const headlineValue =
    mode === 'stock' ? last.a : series.reduce((sum, s) => sum + s.a + s.b, 0);
  const delta = mode === 'stock' ? last.a - first.a : null;
  const shown = hover !== null ? series[hover] : null;

  // Géométrie SVG
  const W = 1000;
  const H = 340;
  const padL = 44;
  const padR = 8;
  const padT = 12;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slot = plotW / series.length;
  const barW = Math.max(2, slot * 0.72);
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));

  const zoneButtons: { id: string; label: string }[] = [
    { id: 'FR', label: t.zones.FR },
    { id: 'ANGLO', label: t.zones.ANGLO },
    { id: 'WORLD', label: t.zones.WORLD },
  ];
  const isCountryZone = !['FR', 'ANGLO', 'WORLD'].includes(zone);

  return (
    <div className="overflow-hidden rounded-2xl bg-slate-950 text-slate-100 shadow-xl ring-1 ring-slate-800">
      {/* Contrôles */}
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-5 py-4">
        <div role="group" aria-label="Zone" className="flex flex-wrap gap-1 rounded-full bg-slate-900 p-1">
          {zoneButtons.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setZone(z.id)}
              aria-pressed={zone === z.id}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                zone === z.id ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="marche-ats-pays">
          {t.otherCountry}
        </label>
        <select
          id="marche-ats-pays"
          value={isCountryZone ? zone : ''}
          onChange={(e) => e.target.value && setZone(e.target.value)}
          className={`rounded-full border px-3.5 py-1.5 text-sm ${
            isCountryZone
              ? 'border-sky-400 bg-sky-400 font-medium text-slate-950'
              : 'border-slate-700 bg-slate-900 text-slate-300'
          }`}
        >
          <option value="">{t.otherCountry}</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.count})
            </option>
          ))}
        </select>
        <div role="group" aria-label="Mesure" className="ml-auto flex gap-1 rounded-full bg-slate-900 p-1">
          {(['stock', 'new'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                mode === m ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {m === 'stock' ? t.stock : t.new}
            </button>
          ))}
        </div>
      </div>

      {/* Chiffre clé */}
      <div className="flex flex-wrap items-end justify-between gap-4 px-5 pt-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
            {mode === 'stock' ? t.stockHeadline : t.newHeadline}
            {mode === 'new' ? ` ${t.since}` : ''}
          </p>
          <p className="mt-1 font-mono text-6xl font-bold tabular-nums leading-none text-white">
            {shown ? shown.a + shown.b : headlineValue}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {shown
              ? monthLabel(shown.m, locale)
              : mode === 'stock'
                ? `${monthLabel(last.m, locale)}${delta !== null ? ` · ${delta >= 0 ? '+' : ''}${delta} ${t.since}` : ''}`
                : ''}
          </p>
        </div>
        {mode === 'new' && (
          <div className="flex gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400" /> {t.precise}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400/35" /> {t.yearOnly}
            </span>
          </div>
        )}
      </div>

      {/* Histogramme */}
      <div className="px-2 pb-2 pt-4 sm:px-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${mode === 'stock' ? t.stockHeadline : t.newHeadline}, ${monthLabel(first.m, locale)} – ${monthLabel(last.m, locale)}`}
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="#1e293b" strokeWidth={1} />
              <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="#64748b">
                {v}
              </text>
            </g>
          ))}
          {series.map((s, i) => {
            const x = padL + i * slot + (slot - barW) / 2;
            const isYear = s.m.endsWith('-01');
            const active = hover === i;
            return (
              <g key={s.m} onMouseEnter={() => setHover(i)}>
                <rect x={padL + i * slot} y={padT} width={slot} height={plotH} fill="transparent" />
                {s.a > 0 && (
                  <rect
                    x={x}
                    y={y(s.a)}
                    width={barW}
                    height={plotH + padT - y(s.a)}
                    rx={1}
                    fill={active ? '#ffffff' : '#38bdf8'}
                  />
                )}
                {s.b > 0 && (
                  <rect
                    x={x}
                    y={y(s.a + s.b)}
                    width={barW}
                    height={y(s.a) - y(s.a + s.b)}
                    rx={1}
                    fill={active ? '#e2e8f0' : 'rgba(56,189,248,0.35)'}
                  />
                )}
                {isYear && (
                  <>
                    <line x1={padL + i * slot} x2={padL + i * slot} y1={padT + plotH} y2={padT + plotH + 6} stroke="#475569" />
                    <text x={padL + i * slot + 2} y={H - 10} fontSize={12} fill="#94a3b8">
                      {s.m.slice(0, 4)}
                    </text>
                  </>
                )}
                <title>{`${monthLabel(s.m, locale)} : ${s.a + s.b}`}</title>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Notes de méthode */}
      <div className="space-y-1 border-t border-slate-800 px-5 py-4 text-xs text-slate-400">
        <p>{t.yearNote}</p>
        {undated > 0 && <p>{t.undated(undated)}</p>}
        <details className="pt-2">
          <summary className="cursor-pointer text-slate-300 hover:text-white">{t.table}</summary>
          <div className="mt-3 max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-300">
                  <th className="py-1 pr-4 font-medium">{t.month}</th>
                  <th className="py-1 font-medium">{mode === 'stock' ? t.stock : t.new}</th>
                </tr>
              </thead>
              <tbody>
                {series.map((s) => (
                  <tr key={s.m} className="border-t border-slate-800">
                    <td className="py-1 pr-4">{monthLabel(s.m, locale)}</td>
                    <td className="py-1 font-mono tabular-nums">{s.a + s.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </div>
  );
}
