// ---------------------------------------------------------------------------
// Recensement des ATS (observatoire du marché)
// ---------------------------------------------------------------------------
// Source de vérité : src/data/recensement-ats.json (ATS recensés, fiche légère)
// + les fiches complètes de src/content/logiciels/*.mdx (fusionnées ici).
//
// Les nouveaux ATS trouvés par la routine de veille arrivent d'abord dans
// src/data/ats-a-valider.json et ne sont publiés qu'après validation
// (scripts/valider-recensement.mjs).
// ---------------------------------------------------------------------------

import recensementData from '@/data/recensement-ats.json';
import { getAllProducts } from '@/lib/mdx';
import { COUNTRY_CODES } from '@/lib/constants';

export type AtsStatus = 'active' | 'closed' | 'acquired';
export type AtsSegment = 'in-house' | 'agency' | 'hris-suite' | 'mixed';

/** Entrée brute du fichier JSON. */
export interface RecensementEntry {
  slug: string;
  name: string;
  website: string | null;
  /** ISO 3166-1 alpha-2, majuscules. */
  country: string;
  /** "YYYY" ou "YYYY-MM" ; null si inconnue. */
  launch: string | null;
  status: AtsStatus;
  /**
   * Date à laquelle le produit a cessé d'être vendu seul (fermeture, ou fusion
   * dans le produit de l'acquéreur). Un ATS racheté mais toujours vendu sous son
   * nom a status "acquired" et endDate null : il reste compté sur le marché.
   */
  endDate: string | null;
  acquiredBy: string | null;
  segment: AtsSegment;
  description: string;
  sources: string[];
  notes?: string | null;
  /** Date d'entrée dans le recensement (YYYY-MM-DD). */
  addedAt: string;
}

/** Entrée publique (recensement + fiches complètes). */
export interface MarketAts {
  slug: string;
  name: string;
  website: string | null;
  country: string;
  launch: string | null;
  status: AtsStatus;
  endDate: string | null;
  acquiredBy: string | null;
  segment: AtsSegment | null;
  description: string;
  sources: string[];
  addedAt: string | null;
  /** True si l'ATS a une fiche complète dans /logiciels. */
  hasFullFiche: boolean;
}

/** Les fiches légères du recensement sont en noindex tant qu'elles restent minces. */
export const RECENSEMENT_FICHES_INDEXABLE = false;

export const CHART_START = '2020-01';

/** Pays rangés dans « Pays anglophones ». */
export const ANGLOPHONE_COUNTRIES = new Set(['US', 'GB', 'CA', 'AU', 'IE', 'NZ', 'ZA']);

export type ZoneId = 'FR' | 'ANGLO' | 'WORLD';

export function inZone(country: string, zone: string): boolean {
  if (zone === 'WORLD') return true;
  if (zone === 'ANGLO') return ANGLOPHONE_COUNTRIES.has(country);
  return country === zone; // zone = code pays
}

function headquarterToIso(hq: string): string {
  const code = COUNTRY_CODES[hq];
  return code ? code.toUpperCase() : hq;
}

const recensement = recensementData as RecensementEntry[];

export function getRecensementEntries(): RecensementEntry[] {
  return recensement;
}

let cache: MarketAts[] | null = null;

/** Tous les ATS du marché : fiches complètes + recensement, dédoublonnés par slug. */
export function getMarketAts(): MarketAts[] {
  if (cache) return cache;
  const bySlug = new Map<string, MarketAts>();

  for (const p of getAllProducts()) {
    bySlug.set(p.slug, {
      slug: p.slug,
      name: p.name,
      website: p.website ?? null,
      country: headquarterToIso(p.headquarter),
      launch: p.founded ? String(p.founded) : null,
      status: 'active',
      endDate: null,
      acquiredBy: null,
      segment: null,
      description: p.description,
      sources: [],
      addedAt: null,
      hasFullFiche: true,
    });
  }

  for (const e of recensement) {
    const full = bySlug.get(e.slug);
    if (full) {
      // La fiche complète reste la référence ; le recensement complète le statut.
      full.status = e.status;
      full.endDate = e.endDate;
      full.acquiredBy = e.acquiredBy;
      full.segment = e.segment;
      if (!full.launch && e.launch) full.launch = e.launch;
      continue;
    }
    bySlug.set(e.slug, {
      slug: e.slug,
      name: e.name,
      website: e.website,
      country: e.country,
      launch: e.launch,
      status: e.status,
      endDate: e.endDate,
      acquiredBy: e.acquiredBy,
      segment: e.segment,
      description: e.description,
      sources: e.sources,
      addedAt: e.addedAt,
      hasFullFiche: false,
    });
  }

  cache = [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return cache;
}

export function getRecensementSlugs(): string[] {
  return getMarketAts()
    .filter((a) => !a.hasFullFiche)
    .map((a) => a.slug);
}

export function getMarketAtsBySlug(slug: string): MarketAts | null {
  return getMarketAts().find((a) => a.slug === slug) ?? null;
}

/** "2026-12" pour le mois courant (UTC). */
export function currentMonth(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Liste des mois "YYYY-MM" de from à to inclus. */
export function monthRange(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

/** Normalise "YYYY" → "YYYY-01" (mois inconnu compté en janvier). */
export function toMonth(d: string): string {
  return d.length === 4 ? `${d}-01` : d.slice(0, 7);
}

/** Nom du pays dans la langue demandée (Intl). */
export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}
