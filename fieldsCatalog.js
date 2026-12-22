const zones = ["Estancia", "Loma Alta", "Bajos Húmedos", "Ruta / Silos", "Monte / Forestal"];
const crops = ["trigo", "soja", "maíz", "girasol", "canola", "sorgo", "avena", "cebada", "alfalfa"];
export const fields = Array.from({ length: 64 }, (_, i) => {
  const zone = i < 14 ? 0 : i < 28 ? 1 : i < 42 ? 2 : i < 54 ? 3 : 4;
  const row = Math.floor(i / 8), col = i % 8;
  const hectares = [1.1, 1.8, 2.4, 3.6, 5.2, 7.5, 12, 18, 26][i % 9];
  const quality = 0.82 + ((i * 17) % 24) / 100;
  const access = zone === 3 ? 1.12 : zone === 0 ? 1.06 : zone === 2 ? 0.94 : 1;
  const state = i % 11 === 0 ? "cosechable" : i % 7 === 0 ? "maleza" : i % 5 === 0 ? "arado" : "rastrojo";
  return {
    id: `lot${i + 1}`,
    number: i + 1,
    name: `Lote ${String(i + 1).padStart(2, "0")}`,
    zone: zones[zone],
    x: -54 + col * 15 + (row % 2) * 3,
    z: -48 + row * 13,
    width: 8 + (i % 5) * 2,
    depth: 7 + (i % 4) * 2,
    hectares,
    quality,
    crop: crops[i % crops.length],
    state,
    price: Math.round(hectares * 780 * quality * access),
    fertility: Math.round(quality * 100),
    owned: i < 4,
  };
});
export const fieldsById = Object.fromEntries(fields.map((field) => [field.id, field]));
export const fieldCount = fields.length;
