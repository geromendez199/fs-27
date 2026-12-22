export const mapsCatalog = [
  { id: "riverbend", name: "Riverbend Springs", region: "Norteamérica", terrain: "llano", crops: ["trigo", "maíz", "soja"], weather: "templado" },
  { id: "hutan", name: "Hutan Pantai", region: "Asia Oriental", terrain: "terrazas", crops: ["arroz", "caña", "palma"], weather: "húmedo" },
  { id: "zielonka", name: "Zielonka", region: "Europa Central", terrain: "parcelas", crops: ["papa", "remolacha", "cebada"], weather: "continental" },
];
export const mapsById = Object.fromEntries(mapsCatalog.map((map) => [map.id, map]));
