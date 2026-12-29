// Checks src/data/disclosures.ts. Used by check-data-invariants.js, so a bad entry fails the build.

const TYPES = new Set(['client', 'investment', 'former_client']);
const FIELDS = new Set(['key', 'type', 'from', 'to', 'public_note']);
const YM = /^20\d\d-(0[1-9]|1[0-2])$/;

/** Same rule as src/lib/vendorSlug.ts. */
export function toVendorSlug(name) {
  return name.toLowerCase().replace(/\s*\(.*?\)/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * @param {string} source contents of disclosures.ts
 * @param {Set<string>} vendorKeys every real "category/vendor-slug"
 * @returns {{ errors: string[], warnings: string[], count: number }}
 */
export function validateDisclosures(source, vendorKeys) {
  const errors = [];
  const warnings = [];
  const body = source.match(/^export const disclosures: Disclosure\[\] = (\[[\s\S]*?\]);\s*$/m);
  let list;
  try {
    list = new Function(`return ${body[1]}`)();
  } catch {
    return { errors: ['disclosures.ts: could not read the list; keep it a plain array of entries'], warnings, count: 0 };
  }

  const keys = new Set(list.map((d) => d?.key));
  list.forEach((d, i) => {
    const at = `disclosures.ts entry ${i + 1} ("${d?.key}")`;
    if (!vendorKeys.has(d.key)) errors.push(`${at}: no such vendor`);
    if (!TYPES.has(d.type)) errors.push(`${at}: invalid type "${d.type}"`);
    if (!YM.test(d.from ?? '')) errors.push(`${at}: "from" must be YYYY-MM`);
    if (d.to !== undefined && !YM.test(d.to)) errors.push(`${at}: "to" must be YYYY-MM`);
    if (d.to && d.from && d.to < d.from) errors.push(`${at}: "to" is before "from"`);
    if (d.type === 'client' && d.to) errors.push(`${at}: has ended, so use type "former_client"`);
    if (d.type === 'former_client' && !d.to) errors.push(`${at}: former_client needs "to"`);
    if (typeof d.public_note !== 'string' || !d.public_note.trim()) errors.push(`${at}: public_note is empty`);
    for (const f of Object.keys(d)) if (!FIELDS.has(f)) errors.push(`${at}: unknown field "${f}"`);

    const [cat, slug] = String(d.key).split('/');
    for (const k of vendorKeys) {
      const [c, s] = k.split('/');
      if (s === slug && c !== cat && !keys.has(k)) warnings.push(`${at}: "${k}" may be the same company and has no disclosure`);
    }
  });
  return { errors, warnings, count: list.length };
}
