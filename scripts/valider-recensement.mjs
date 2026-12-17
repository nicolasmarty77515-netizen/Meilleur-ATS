#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Valide les propositions de la veille ATS.
//
//   node scripts/valider-recensement.mjs          -> applique les décisions
//   node scripts/valider-recensement.mjs --check  -> contrôle sans rien écrire
//
// Fichiers (src/data/) :
//   ats-a-valider.json   propositions de la routine. Mettre "decision": "ok" ou "non".
//   recensement-ats.json recensement publié (alimente /marche-ats).
//   ats-rejetes.json     propositions refusées : la veille ne les reproposera pas.
//
// Une proposition "type": "nouveau" ajoute un ATS ; "type": "maj" modifie les
// champs fournis d'un ATS déjà recensé (ex. fermeture, rachat).
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
const F = {
  todo: join(DATA, 'ats-a-valider.json'),
  census: join(DATA, 'recensement-ats.json'),
  rejected: join(DATA, 'ats-rejetes.json'),
};
const checkOnly = process.argv.includes('--check');

const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []);
const write = (f, v) => writeFileSync(f, JSON.stringify(v, null, 2) + '\n', 'utf8');

const DATE_RE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
const STATUSES = ['active', 'closed', 'acquired'];
const SEGMENTS = ['in-house', 'agency', 'hris-suite', 'mixed'];
const FIELDS = ['slug', 'name', 'website', 'country', 'launch', 'status', 'endDate', 'acquiredBy', 'segment', 'description', 'sources', 'notes', 'addedAt'];

export function slugify(s) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function validate(e) {
  const errs = [];
  if (!e.name) errs.push('name manquant');
  if (!/^[A-Z]{2}$/.test(e.country ?? '')) errs.push(`country invalide (${e.country})`);
  if (e.launch !== null && !DATE_RE.test(e.launch ?? '')) errs.push(`launch invalide (${e.launch})`);
  if (e.endDate !== null && e.endDate !== undefined && !DATE_RE.test(e.endDate)) errs.push(`endDate invalide (${e.endDate})`);
  if (!STATUSES.includes(e.status)) errs.push(`status invalide (${e.status})`);
  if (!SEGMENTS.includes(e.segment)) errs.push(`segment invalide (${e.segment})`);
  if (!e.description) errs.push('description manquante');
  if (!Array.isArray(e.sources) || e.sources.length === 0) errs.push('aucune source');
  return errs;
}

const todo = read(F.todo);
const census = read(F.census);
const rejected = read(F.rejected);
const bySlug = new Map(census.map((e) => [e.slug, e]));
const today = new Date().toISOString().slice(0, 10);

const keep = [];
let added = 0, updated = 0, refused = 0, errors = 0;

for (const p of todo) {
  if (p.decision === 'non') {
    rejected.push({ name: p.name, slug: p.slug ?? slugify(p.name), website: p.website ?? null, reason: p.reason ?? null, rejectedAt: today });
    refused++;
    continue;
  }
  if (p.decision !== 'ok') {
    keep.push(p);
    continue;
  }

  if (p.type === 'maj') {
    const target = bySlug.get(p.slug);
    if (!target) {
      console.error(`✗ maj ${p.slug} : ATS introuvable dans le recensement`);
      errors++;
      keep.push(p);
      continue;
    }
    for (const k of FIELDS) if (k !== 'slug' && k !== 'addedAt' && p[k] !== undefined) target[k] = p[k];
    const errs = validate(target);
    if (errs.length) {
      console.error(`✗ maj ${p.slug} : ${errs.join(', ')}`);
      errors++;
      continue;
    }
    updated++;
    continue;
  }

  const entry = Object.fromEntries(FIELDS.map((k) => [k, p[k] ?? null]));
  entry.slug = p.slug || slugify(p.name);
  entry.addedAt = today;
  entry.sources = p.sources ?? [];
  const errs = validate(entry);
  if (bySlug.has(entry.slug)) errs.push(`slug déjà présent (${entry.slug})`);
  if (errs.length) {
    console.error(`✗ ${p.name} : ${errs.join(', ')}`);
    errors++;
    keep.push(p);
    continue;
  }
  census.push(entry);
  bySlug.set(entry.slug, entry);
  added++;
}

census.sort((a, b) => a.slug.localeCompare(b.slug));
console.log(`${added} ajouté(s), ${updated} mis à jour, ${refused} refusé(s), ${keep.length} en attente, ${errors} erreur(s).`);

if (!checkOnly) {
  write(F.census, census);
  write(F.todo, keep);
  write(F.rejected, rejected);
}
process.exitCode = errors ? 1 : 0;
