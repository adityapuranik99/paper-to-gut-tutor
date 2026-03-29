export function normalizeToken(input) {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function extractArxivId(rawArxiv) {
  if (!rawArxiv) {
    return '';
  }

  const value = String(rawArxiv).trim();
  const urlMatch = value.match(/arxiv\.org\/(abs|pdf)\/([^v?/#]+(?:v\d+)?)/i);
  if (urlMatch) {
    return urlMatch[2].replace(/\.pdf$/i, '');
  }

  const idMatch = value.match(/(\d{4}\.\d{4,5}(?:v\d+)?)/i);
  if (idMatch) {
    return idMatch[1];
  }

  return value;
}

export function computeBaseSlug({ title, year, arxiv }) {
  const arxivId = extractArxivId(arxiv);
  if (arxivId) {
    return normalizeToken(arxivId);
  }

  const titlePart = normalizeToken(title || 'untitled-paper');
  const yearPart = Number.isInteger(Number(year)) ? String(year) : 'unknown-year';
  return normalizeToken(`${titlePart}-${yearPart}`);
}

export function resolveCollision(baseSlug, existingSlugs) {
  const existing = new Set(existingSlugs);

  if (!existing.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  while (existing.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }

  return `${baseSlug}-${suffix}`;
}
