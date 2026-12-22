// Inputs and outputs are integer units. Each operation is atomic.
/** @typedef {[string,Record<string,number>,Record<string,number>,string?]} Recipe */
/** @type {Recipe[]} */
export const recipes = [
  ["Comprar gallinas", { money: 90 }, { hen: 1 }],
  ["Alimentar gallinas", { barley: 12 }, { eggs: 20 }, "hen"],
  ["Vender huevos", { eggs: 20 }, { money: 39 }],
  ["Comprar vaca", { money: 350 }, { cow: 1 }],
  ["Mezclar ración", { corn: 20, barley: 10 }, { feed: 30 }],
  ["Ordeñar", { feed: 30 }, { milk: 22, manure: 10 }, "cow"],
  ["Quesería", { milk: 22 }, { money: 108 }],
  ["Biogás", { manure: 10 }, { money: 19 }],
  ["Plantar bosque", { money: 120 }, { forest: 1 }],
  ["Talar", { forest: 1 }, { logs: 8 }],
  ["Aserradero", { logs: 4 }, { boards: 6 }],
  ["Vender tablas", { boards: 6 }, { money: 80 }],
  ["Instalar paneles", { money: 750 }, { solar: 1 }],
];
const names = {
  money: "$",
  barley: "cebada",
  corn: "maíz",
  hen: "gallinas",
  cow: "vacas",
  milk: "leche",
  manure: "estiércol",
  feed: "ración",
  eggs: "huevos",
  forest: "bosque",
  logs: "troncos",
  boards: "tablas",
  solar: "paneles",
};
function inventory(v) {
  return { ...v.goods, barley: v.stock[1], corn: v.stock[2], money: v.money };
}
/** @param {Recipe} recipe */
export function produce(v, recipe) {
  const [, input, output, requires] = recipe;
  const items = inventory(v);
  if (requires && !items[requires]) return false;
  for (const [key, n] of Object.entries(input))
    if ((items[key] || 0) + 1e-8 < n) return false;
  for (const [key, n] of Object.entries(input))
    items[key] = Math.max(0, items[key] - n);
  for (const [key, n] of Object.entries(output))
    items[key] = (items[key] || 0) + n;
  const { money, corn, barley, ...goods } = items;
  v.goods = goods;
  v.money = money;
  v.stock[1] = barley;
  v.stock[2] = corn;
  return true;
}
const list = (obj) =>
  Object.entries(obj)
    .map(([k, n]) => n + " " + names[k])
    .join(" + ");
export function operations(v, update) {
  const panel = document.getElementById("operations");
  recipes.forEach((recipe) => {
    const [name, cost, out, needs] = recipe;
    const b = document.createElement("button");
    b.textContent =
      name +
      " · " +
      list(cost) +
      " → " +
      list(out) +
      (needs ? " (" + names[needs] + ")" : "");
    b.onclick = () => {
      const ok = produce(v, recipe);
      update();
      document.getElementById("status").textContent = ok
        ? name + " ✓"
        : "Faltan recursos o animales";
    };
    panel.append(b);
  });
  return () =>
    (document.getElementById("assets").textContent =
      list(v.goods) || "Sin existencias");
}
