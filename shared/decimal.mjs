// Exact fixed-point arithmetic: six decimal places; no binary floating-point money math.
export const SCALE = 1_000_000n;
export function toMicros(value) {
  const s = String(value ?? '').trim();
  if (!/^-?\d+(?:\.\d{1,8})?$/.test(s)) throw new Error(`Invalid decimal: ${s}`);
  const neg = s.startsWith('-');
  const raw = neg ? s.slice(1) : s;
  const [whole, frac=''] = raw.split('.');
  const padded = (frac + '00000000').slice(0, 8);
  const first6 = BigInt(padded.slice(0, 6));
  const round = Number(padded[6]) >= 5 ? 1n : 0n;
  const n = BigInt(whole) * SCALE + first6 + round;
  return neg ? -n : n;
}
export function fromMicros(value) {
  const n = BigInt(value);
  const sign = n < 0n ? '-' : '';
  const abs = n < 0n ? -n : n;
  const whole = abs / SCALE;
  const frac = String(abs % SCALE).padStart(6, '0').replace(/0+$/, '') || '0';
  return `${sign}${whole}.${frac}`;
}
export function roundDiv(numerator, denominator) {
  const n = BigInt(numerator), d = BigInt(denominator);
  if (d === 0n) throw new Error('Division by zero');
  const sign = (n < 0n) !== (d < 0n) ? -1n : 1n;
  const a = n < 0n ? -n : n, b = d < 0n ? -d : d;
  return sign * ((a + b / 2n) / b);
}
export function mul(a, b) { return roundDiv(BigInt(a) * BigInt(b), SCALE); }
export function div(a, b) { return roundDiv(BigInt(a) * SCALE, BigInt(b)); }
export function convertToMyrMicros(priceMicros, currency, pricePer, fxRateMicros) {
  if (currency === 'MYR') return roundDiv(BigInt(priceMicros), BigInt(pricePer));
  if (!fxRateMicros) throw new Error(`No MYR exchange rate for ${currency}`);
  return roundDiv(BigInt(priceMicros) * BigInt(fxRateMicros), SCALE * BigInt(pricePer));
}
export function average(values) {
  if (!values.length) return null;
  return roundDiv(values.reduce((a,b)=>a+BigInt(b),0n), BigInt(values.length));
}
export function percentChange(oldMicros, newMicros) {
  const oldN=BigInt(oldMicros), newN=BigInt(newMicros);
  if (oldN===0n) return null;
  return Number(roundDiv((newN-oldN)*10000n, oldN))/100;
}
