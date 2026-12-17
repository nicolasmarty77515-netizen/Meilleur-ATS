import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/LocaleLink';
import { generateBreadcrumbSchema } from '@/lib/schema';
import SchemaMarkup from '@/components/SchemaMarkup';
import Breadcrumb from '@/components/Breadcrumb';
import CountryFlag from '@/components/CountryFlag';
import { getDictionary, type Locale } from '@/lib/i18n';
import {
  RECENSEMENT_FICHES_INDEXABLE,
  countryName,
  getMarketAtsBySlug,
  getRecensementSlugs,
} from '@/lib/recensement';

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

const SEGMENTS = {
  fr: {
    'in-house': 'ATS pour le recrutement en entreprise',
    agency: "ATS et CRM pour cabinets de recrutement et agences d'intérim",
    'hris-suite': 'Suite SIRH avec module de recrutement',
    mixed: 'Entreprises et cabinets de recrutement',
  },
  en: {
    'in-house': 'In-house recruiting ATS',
    agency: 'ATS and CRM for recruitment and staffing agencies',
    'hris-suite': 'HR suite with a recruiting module',
    mixed: 'In-house teams and agencies',
  },
} as const;

const COPY = {
  fr: {
    crumb: 'Marché des ATS',
    titleSuffix: 'fiche ATS (recensement)',
    country: "Pays de l'éditeur",
    launch: 'Lancement',
    unknown: 'Inconnu',
    status: 'Statut',
    active: 'Actif',
    acquiredActive: (by: string) => `Racheté par ${by}, toujours commercialisé`,
    acquiredEnded: (by: string | null, d: string | null) =>
      `Absorbé${by ? ` par ${by}` : ''}${d ? ` en ${d}` : ''}`,
    closed: (d: string | null) => `Arrêté${d ? ` en ${d}` : ''}`,
    segment: 'Positionnement',
    website: 'Site officiel',
    sources: 'Sources',
    notice:
      "Cette fiche fait partie de notre recensement du marché. Elle n'a pas encore été testée par notre équipe : pas de note, ni de tarif vérifié.",
    back: 'Voir tout le marché des ATS',
  },
  en: {
    crumb: 'ATS market',
    titleSuffix: 'ATS profile (census)',
    country: 'Vendor country',
    launch: 'Launch',
    unknown: 'Unknown',
    status: 'Status',
    active: 'Active',
    acquiredActive: (by: string) => `Acquired by ${by}, still sold`,
    acquiredEnded: (by: string | null, d: string | null) =>
      `Merged${by ? ` into ${by}` : ''}${d ? ` in ${d}` : ''}`,
    closed: (d: string | null) => `Closed${d ? ` in ${d}` : ''}`,
    segment: 'Positioning',
    website: 'Official website',
    sources: 'Sources',
    notice:
      'This profile is part of our market census. It has not been tested by our team yet: no rating and no verified pricing.',
    back: 'See the whole ATS market',
  },
};

export async function generateStaticParams() {
  return ['fr', 'en'].flatMap((locale) => getRecensementSlugs().map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = getMarketAtsBySlug(slug);
  if (!a || a.hasFullFiche) return {};
  const c = COPY[locale === 'en' ? 'en' : 'fr'];
  return {
    title: `${a.name} : ${c.titleSuffix}`,
    description: a.description,
    alternates: { canonical: `/marche-ats/${slug}` },
    ...(RECENSEMENT_FICHES_INDEXABLE ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function RecensementAtsPage({ params }: PageProps) {
  const { locale, slug } = await params;
  const loc: 'fr' | 'en' = locale === 'en' ? 'en' : 'fr';
  const c = COPY[loc];
  const dict = await getDictionary(locale as Locale);
  const a = getMarketAtsBySlug(slug);
  if (!a || a.hasFullFiche) notFound();

  const statusLabel =
    a.status === 'closed'
      ? c.closed(a.endDate)
      : a.status === 'acquired'
        ? a.endDate
          ? c.acquiredEnded(a.acquiredBy, a.endDate)
          : c.acquiredActive(a.acquiredBy ?? '?')
        : c.active;

  const breadcrumb = generateBreadcrumbSchema([
    { name: dict.common.home, url: '/' },
    { name: c.crumb, url: '/marche-ats' },
    { name: a.name, url: `/marche-ats/${slug}` },
  ]);

  const rows: [string, React.ReactNode][] = [
    [
      c.country,
      <span key="c" className="flex items-center gap-2">
        <CountryFlag country={a.country} code={a.country} size="sm" />
        {countryName(a.country, loc)}
      </span>,
    ],
    [c.launch, a.launch ?? c.unknown],
    [c.status, statusLabel],
  ];
  if (a.segment) rows.push([c.segment, SEGMENTS[loc][a.segment]]);

  return (
    <>
      <SchemaMarkup schema={[breadcrumb]} />
      <article className="py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: dict.common.home, href: '/' },
              { label: c.crumb, href: '/marche-ats' },
              { label: a.name },
            ]}
          />

          <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-900">{a.name}</h1>
          <p className="mt-3 text-lg text-gray-600">{a.description}</p>

          <dl className="mt-8 divide-y divide-gray-200 border-y border-gray-200">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[11rem_1fr] gap-4 py-3 text-sm">
                <dt className="text-gray-500">{k}</dt>
                <dd className="font-medium text-gray-900">{v}</dd>
              </div>
            ))}
            {a.website && (
              <div className="grid grid-cols-[11rem_1fr] gap-4 py-3 text-sm">
                <dt className="text-gray-500">{c.website}</dt>
                <dd>
                  <a
                    href={a.website}
                    target="_blank"
                    rel="noopener nofollow"
                    className="font-medium text-blue-700 hover:text-blue-800"
                  >
                    {a.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                  </a>
                </dd>
              </div>
            )}
          </dl>

          <p className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">{c.notice}</p>

          {a.sources.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">{c.sources}</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {a.sources.map((s) => (
                  <li key={s} className="truncate">
                    <a href={s} target="_blank" rel="noopener nofollow" className="text-gray-600 hover:text-blue-700">
                      {s}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-10">
            <Link href="/marche-ats" className="font-semibold text-blue-700 hover:text-blue-800">
              {c.back} →
            </Link>
          </p>
        </div>
      </article>
    </>
  );
}
