const cereals = ["trigo", "cebada", "avena", "canola", "soja", "sorgo", "maíz", "girasol"];
const rice = ["arroz", "arroz_largo"];
const vegetables = ["espinaca", "arvejas", "chauchas"];
const roots = ["papa", "remolacha", "zanahoria", "chirivía", "remolacha_roja"];
const industrial = ["algodón", "caña", "uvas", "aceitunas", "álamos"];
export const cropsCatalog = [...cereals, ...rice, ...vegetables, ...roots, ...industrial].map((id, index) => ({
  id, family: index < 8 ? "cereales" : index < 10 ? "arroz" : index < 13 ? "verduras" : index < 18 ? "raíces" : "industriales",
  growthDays: 4 + (index % 5), yieldPerHa: 250 + index * 35, basePrice: 0.8 + index * 0.12,
}));
export const cropById = Object.fromEntries(cropsCatalog.map((crop) => [crop.id, crop]));
