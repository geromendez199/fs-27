export const seasons = ["Primavera", "Verano", "Otoño", "Invierno"];
export function climate(v) {
  const phase = v.day + v.hour / 24,
    season = Math.floor(phase / 3) % 4;
  const front = Math.sin(phase * 13.7 + 2.4) + 0.33 * Math.sin(phase * 32.1);
  const wet = Math.max(0, Math.min(1, (front - 0.48) * 1.85));
  const hail = front > 1.14 && season !== 1;
  return {
    wet,
    hail,
    season,
    wind: 0.7 + wet * 1.7 + 0.28 * Math.cos(phase * 42),
    blend: (phase % 3) / 3,
  };
}
export function advance(v, hours) {
  v.hour += hours;
  while (v.hour >= 24) {
    v.hour -= 24;
    v.day++;
    v.money += (v.goods?.solar || 0) * 85;
  }
}
