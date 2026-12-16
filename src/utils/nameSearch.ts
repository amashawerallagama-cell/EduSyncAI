/**
 * Ranks names (universities, faculties, departments…) against what the user
 * types, so short forms find the full name:
 *   "rusl" / "RUSL" -> Rajarata University of Sri Lanka
 *   "usj"           -> University of Sri Jayewardenepura
 *   "fms"           -> Faculty of Management Studies
 *   "is"            -> Department of Information Systems
 *   "raj", "colombo", "info sys" also work (word prefixes / substrings).
 */

/** Small words that abbreviations usually skip (University "of" Colombo -> UoC / UC). */
const STOP_WORDS = new Set(['of', 'the', 'and', 'in', 'for', 'at', 'on', '&']);
/** Leading generic words that people often leave out ("Department of IS" -> "IS"). */
const GENERIC_WORDS = new Set(['department', 'faculty', 'dept', 'school', 'institute', 'unit']);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // Pāli -> pali
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Every reasonable abbreviation of a name, lower-case. */
export function abbreviationsOf(name: string): string[] {
  const all = words(name);
  const significant = all.filter((w) => !STOP_WORDS.has(w));
  const core = significant.filter((w) => !GENERIC_WORDS.has(w));
  const initials = (list: string[]) => list.map((w) => w[0]).join('');
  const variants = new Set([initials(all), initials(significant), initials(core)]);
  // An abbreviation already written in the name, e.g. "(UCSC)", "(MBBS)".
  for (const match of name.matchAll(/\(([A-Za-z.&]{2,})\)/g)) {
    variants.add(match[1].replace(/[^A-Za-z]/g, '').toLowerCase());
  }
  variants.delete('');
  return Array.from(variants);
}

/** Short form shown next to a suggestion, e.g. "RUSL". */
export function displayAbbreviation(name: string): string {
  const all = words(name).filter((w) => !STOP_WORDS.has(w) && !GENERIC_WORDS.has(w));
  return all.length >= 2 ? all.map((w) => w[0]).join('').toUpperCase() : '';
}

/** 0 = no match; higher = better. */
export function scoreName(name: string, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 1;

  const lowerName = name.toLowerCase();
  const nameWords = words(name);
  const compactQuery = query.replace(/[^a-z0-9]/g, '');
  const abbreviations = abbreviationsOf(name);

  if (compactQuery && abbreviations.includes(compactQuery)) return 100;
  if (lowerName.startsWith(query)) return 90;
  if (compactQuery.length >= 2 && abbreviations.some((a) => a.startsWith(compactQuery))) return 85;

  const queryWords = words(query);
  if (
    queryWords.length > 0 &&
    queryWords.every((qw) => nameWords.some((nw) => nw.startsWith(qw)))
  ) {
    return queryWords.length > 1 ? 75 : 70;
  }
  if (lowerName.includes(query)) return 60;
  if (compactQuery.length >= 2 && abbreviations.some((a) => a.includes(compactQuery))) return 50;
  return 0;
}

/** Options matching the query, best first; ties keep the original order. */
export function searchNames(options: string[], query: string): string[] {
  if (!query.trim()) return options;
  return options
    .map((name, index) => ({ name, index, score: scoreName(name, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.name);
}
