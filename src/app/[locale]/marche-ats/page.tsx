import type { Metadata } from 'next';
import Link from '@/components/LocaleLink';
import { generateBreadcrumbSchema } from '@/lib/schema';
import SchemaMarkup from '@/components/SchemaMarkup';
import Breadcrumb from '@/components/Breadcrumb';
import CountryFlag from '@/components/CountryFlag';
import MarcheAtsChart, { type ChartAts, type ChartCountry } from '@/components/MarcheAtsChart';
import { getDictionary, type Locale } from '@/lib/i18n';
import { SITE_URL } from '@/lib/constants';
import {
  ANGLOPHONE_COUNTRIES,
  CHART_START,
  countryName,
  currentMonth,
  getMarketAts,
  inZone,
  monthRange,
  toMonth,
} from '@/lib/recensement';

interface PageProps {
  params: Promise<{ locale: string }>;
}

const COPY = {
  fr: {
    title: 'Observatoire du marché des ATS : combien de logiciels de recrutement en France et dans le monde',
    metaDescription:
      "Nombre d'ATS sur le marché français, anglophone et mondial, mois par mois depuis 2020. Recensement sourcé des logiciels de recrutement, mis à jour en continu.",
    crumb: 'Marché des ATS',
    kicker: 'Observatoire',
    h1: 'Le marché des ATS, mois par mois',
    lead: (world: number, fr: number, anglo: number, countries: number, dated: number) =>
      `Nous recensons ${world} logiciels de recrutement (ATS) actifs dans ${countries} pays, dont ${fr} en France et ${anglo} dans les pays anglophones. ${dated} ont une date de lancement connue et forment le graphique. Chaque ATS est sourcé ; une veille ajoute chaque semaine les nouveaux éditeurs.`,
    byCountry: 'Répartition par pays',
    byCountryLead: "ATS actifs aujourd'hui, selon le pays du siège de l'éditeur.",
    latest: 'Derniers lancements recensés',
    directory: 'Tous les ATS recensés',
    directoryLead: (n: number) => `${n} éditeurs, actifs ou disparus. Les fiches complètes sont en gras.`,
    launched: 'Lancé en',
    unknown: 'date inconnue',
    closed: 'arrêté',
    merged: 'absorbé',
    method: 'Méthode',
    methodItems: [
      "Un ATS est un logiciel dont le cœur gère le suivi des candidatures : ATS d'entreprise, CRM-ATS de cabinet ou d'agence d'intérim, suite SIRH dotée d'un vrai module de recrutement. Les jobboards, outils de multidiffusion seuls et chatbots de sourcing sans pipeline sont exclus.",
      "La date de lancement est celle du produit, à défaut celle de la création de l'éditeur. Le mois n'est retenu que lorsqu'une source le donne (registre des sociétés, communiqué).",
      "Un ATS racheté mais toujours vendu sous son nom reste compté. Il sort du marché à la date de sa fermeture ou de sa fusion dans un autre produit.",
      "Le pays retenu est celui du siège de l'éditeur. « Pays anglophones » regroupe les États-Unis, le Royaume-Uni, le Canada, l'Australie, l'Irlande, la Nouvelle-Zélande et l'Afrique du Sud.",
      "Une veille recherche chaque semaine les nouveaux ATS. Chaque proposition est vérifiée avant publication.",
    ],
    missing: 'Un ATS manque ou une date est fausse ?',
    contact: 'Écrivez-nous',
  },
  en: {
    title: 'ATS market observatory: how many recruiting software vendors in France and worldwide',
    metaDescription:
      'Number of ATS on the French, English-speaking and global markets, month by month since 2020. A sourced census of recruiting software, continuously updated.',
    crumb: 'ATS market',
    kicker: 'Observatory',
    h1: 'The ATS market, month by month',
    lead: (world: number, fr: number, anglo: number, countries: number, dated: number) =>
      `We track ${world} active applicant tracking systems in ${countries} countries, including ${fr} in France and ${anglo} in English-speaking countries. ${dated} have a known launch date and make up the chart. Every ATS is sourced; a weekly watch adds new vendors.`,
    byCountry: 'Breakdown by country',
    byCountryLead: "Active ATS today, by the vendor's headquarters country.",
    latest: 'Latest launches tracked',
    directory: 'All tracked ATS',
    directoryLead: (n: number) => `${n} vendors, active or gone. Full reviews are in bold.`,
    launched: 'Launched',
    unknown: 'unknown date',
    closed: 'closed',
    merged: 'merged',
    method: 'Method',
    methodItems: [
      'An ATS is software whose core is applicant tracking: in-house ATS, agency or staffing CRM-ATS, or an HR suite with a real recruiting module. Job boards, multiposting-only tools and sourcing chatbots without a pipeline are excluded.',
      "The launch date is the product's, or failing that the vendor's founding date. The month is only used when a source gives it (company register, press release).",
      'An acquired ATS still sold under its own name keeps being counted. It leaves the market when it closes or is merged into another product.',
      "The country is the vendor's headquarters. English-speaking countries are the US, UK, Canada, Australia, Ireland, New Zealand and South Africa.",
      'A weekly watch looks for new ATS. Each proposal is checked before publication.',
    ],
    missing: 'Missing an ATS, or a wrong date?',
    contact: 'Tell us',
  },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'fr'];
  return {
    title: c.title,
    description: c.metaDescription,
    alternates: { canonical: '/marche-ats' },
    keywords: ['nombre ATS France', 'marché des ATS', 'logiciels de recrutement', 'observatoire ATS'],
  };
}

function isActiveNow(a: { endDate: string | null }, month: string) {
  return !a.endDate || toMonth(a.endDate) > month;
}

export default async function MarcheAtsPage({ params }: PageProps) {
  const { locale } = await params;
  const loc: 'fr' | 'en' = locale === 'en' ? 'en' : 'fr';
  const c = COPY[loc];
  const dict = await getDictionary(locale as Locale);

  const all = getMarketAts();
  const now = currentMonth();
  const active = all.filter((a) => isActiveNow(a, now));

  // Pays
  const counts = new Map<string, number>();
  for (const a of active) counts.set(a.country, (counts.get(a.country) ?? 0) + 1);
  const countries: ChartCountry[] = [...counts.entries()]
    .map(([code, count]) => ({ code, count, name: countryName(code, loc) }))
    .sort((x, y) => y.count - x.count || x.name.localeCompare(y.name, loc));
  const maxCountry = countries[0]?.count ?? 1;

  const frCount = active.filter((a) => inZone(a.country, 'FR')).length;
  const angloCount = active.filter((a) => inZone(a.country, 'ANGLO')).length;

  const chartEntries: ChartAts[] = all.map((a) => ({ c: a.country, l: a.launch, e: a.endDate }));
  const months = monthRange(CHART_START, now);

  const latest = all
    .filter((a) => a.launch && toMonth(a.launch) >= CHART_START)
    .sort((x, y) => (toMonth(y.launch!) > toMonth(x.launch!) ? 1 : -1))
    .slice(0, 12);

  const ficheHref = (a: { slug: string; hasFullFiche: boolean }) =>
    a.hasFullFiche ? `/logiciels/${a.slug}` : `/marche-ats/${a.slug}`;

  const breadcrumb = generateBreadcrumbSchema([
    { name: dict.common.home, url: '/' },
    { name: c.crumb, url: '/marche-ats' },
  ]);
  const dataset = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: c.h1,
    description: c.metaDescription,
    url: `${SITE_URL}/marche-ats`,
    temporalCoverage: `${CHART_START}/..`,
    spatialCoverage: 'Worldwide',
    variableMeasured: loc === 'fr' ? "Nombre d'ATS actifs par mois et par pays" : 'Active ATS per month and country',
    isAccessibleForFree: true,
    dateModified: new Date().toISOString().slice(0, 10),
  };

  return (
    <>
      <SchemaMarkup schema={[breadcrumb, dataset]} />

      <section className="py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: dict.common.home, href: '/' }, { label: c.crumb }]} />

          <header className="mt-6 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">{c.kicker}</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">{c.h1}</h1>
            <p className="mt-4 text-lg text-gray-600">
              {c.lead(active.length, frCount, angloCount, countries.length, active.filter((a) => a.launch).length)}
            </p>
          </header>

          <div className="mt-10">
            <MarcheAtsChart
              entries={chartEntries}
              months={months}
              countries={countries}
              anglophone={[...ANGLOPHONE_COUNTRIES]}
              locale={loc}
            />
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-[3fr_2fr]">
            {/* Par pays */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{c.byCountry}</h2>
              <p className="mt-1 text-sm text-gray-500">{c.byCountryLead}</p>
              <ol className="mt-6 space-y-2">
                {countries.map((ct) => (
                  <li key={ct.code} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
                    <span className="flex items-center gap-2 truncate text-gray-700">
                      <CountryFlag country={ct.name} code={ct.code} size="sm" />
                      {ct.name}
                    </span>
                    <span className="h-3 rounded-full bg-gray-100">
                      <span
                        className="block h-3 rounded-full bg-blue-600"
                        style={{ width: `${Math.max(2, (ct.count / maxCountry) * 100)}%` }}
                      />
                    </span>
                    <span className="text-right font-mono tabular-nums text-gray-900">{ct.count}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Derniers lancements */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{c.latest}</h2>
              <ul className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
                {latest.map((a) => (
                  <li key={a.slug} className="flex items-baseline justify-between gap-3 py-3">
                    <Link href={ficheHref(a)} className="font-medium text-gray-900 hover:text-blue-700">
                      {a.name}
                    </Link>
                    <span className="shrink-0 text-xs text-gray-500">
                      {countryName(a.country, loc)} · {a.launch}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Annuaire */}
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900">{c.directory}</h2>
            <p className="mt-1 text-sm text-gray-500">{c.directoryLead(all.length)}</p>
            <ul className="mt-6 columns-1 gap-8 text-sm sm:columns-2 lg:columns-3">
              {all.map((a) => {
                const gone = !isActiveNow(a, now);
                return (
                  <li key={a.slug} className="break-inside-avoid py-1">
                    <Link
                      href={ficheHref(a)}
                      className={`${a.hasFullFiche ? 'font-semibold text-gray-900' : 'text-gray-700'} hover:text-blue-700 ${gone ? 'line-through decoration-gray-400' : ''}`}
                    >
                      {a.name}
                    </Link>{' '}
                    <span className="text-xs text-gray-400">
                      {a.country} · {a.launch ?? c.unknown}
                      {gone ? ` · ${a.status === 'closed' ? c.closed : c.merged}` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Méthode */}
          <div className="mt-16 max-w-3xl rounded-2xl border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900">{c.method}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-600">
              {c.methodItems.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-gray-600">
              {c.missing}{' '}
              <Link href="/contact" className="font-medium text-blue-700 hover:text-blue-800">
                {c.contact}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
