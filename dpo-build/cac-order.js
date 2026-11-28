// Orden de presentación por código visible, nunca por UUID.
const collator = new Intl.Collator('es', {numeric:true, sensitivity:'base'});
export function compareCac(a,b) {
  const label = value => typeof value === 'string' ? value : String(value?.name || value?.code || '');
  return collator.compare(label(a),label(b));
}
export function orderedCacs(cacs) { return [...cacs].sort(compareCac); }
