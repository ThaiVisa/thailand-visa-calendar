// Ordinary passports, tourism only. Thailand MFA / Royal Thai Embassy Helsinki, 15 Sep 2026.
const general = 'AU AT BH BE BG BT BN CA HR CY CZ DK EE FJ FI FR GE DE GR HU IS IN ID IE IL IT JP JO KW KG LV LI LT LU MT MY MV NL NZ NO OM PH PL PT QA RO SA SG SK SI ZA ES SE CH TW TR UA AE GB US';
const bilateral = 'CN HK KZ LA MO MN RU TL VN';

export const limits = new Map();
for (const [days, list] of [
  [14, 'KH MM'],
  [15, 'SC MU'],
  [30, `${general} ${bilateral}`],
  [90, 'AR BR CL KR PE'],
]) {
  for (const code of list.split(' ')) limits.set(code, days);
}

export const rolling = (code) => code === 'CN' || code === 'KZ';

export function single(code, start, end) {
  const limit = limits.get(code);
  if (!limit || !Number.isInteger(start) || !Number.isInteger(end)) throw Error('15');
  if (start < Date.UTC(2026, 8, 15) / 86400000 || end > Date.UTC(2099, 11, 31) / 86400000) {
    throw Error('28');
  }
  if (end < start) throw Error('16');
  return { limit, days: end - start + 1, last: start + limit - 1 };
}
