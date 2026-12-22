import { serviceCost } from "./mechanics.js";
import { operations } from "./production.js";
export const crops = [
  "Trigo",
  "Cebada",
  "Maíz",
  "Arroz",
  "Soja",
  "Girasol",
  "Sorgo",
  "Alfalfa",
  "Pasto",
];
export const modes = [
  { name: "Nuevo granjero", money: 4500, owned: true },
  { name: "Encargado de granja", money: 24000, owned: false },
  { name: "Empezar de cero", money: 950, owned: false },
  { name: "Sandbox", money: 999999, owned: true },
];
export function price(v, crop = v.cargo) {
  return (
    Math.round(
      [2, 1.8, 2.4, 3, 2.6, 2.7, 1.7, 1.5, 1.2][crop] *
        (1 + 0.23 * Math.sin((v.day * Math.PI) / 6 + crop)) *
        (v.mode === 2 ? 0.75 : 1) *
        100,
    ) / 100
  );
}
export function mill(v) {
  if (v.stock[0] < 50) return false;
  v.stock[0] -= 50;
  v.flour += 40;
  return true;
}
export function bake(v) {
  if (v.flour < 40) return false;
  v.flour -= 40;
  v.money += 155;
  return true;
}
export function initFarm(v, notify, save, close) {
  const $ = (id) => document.getElementById(id);
  const refresh = operations(v, () => {
    update();
    save();
  });
  const update = () => {
    refresh();
    $("repair").textContent =
      "Reparar · Desgaste " +
      Math.round(v.wear * 100) +
      " % · $" +
      serviceCost(v);
    $("summary").textContent =
      modes[v.mode].name +
      " · Mes " +
      ((v.day % 12) + 1) +
      " · " +
      crops[v.cargo] +
      " $" +
      price(v) +
      "/kg";
    $("seed").textContent = "Semilla · " + crops[v.seed];
    $("store").textContent = "Descarga · " + (v.store ? "Almacenar" : "Vender");
    $("stock").textContent =
      crops
        .map((c, i) => c + " " + Math.round(v.stock[i]) + " kg")
        .join(" · ") +
      " · Harina " +
      v.flour +
      " kg";

    $("loan").textContent = v.debt
      ? "Devolver $2200"
      : "Pedir préstamo de $2000";
    $("wash").textContent =
      "Hidrolavadora · Suciedad " + Math.round(v.dirt * 100) + " %";
  };
  const action = (id, fn) =>
    ($(id).onclick = () => {
      const msg = fn();
      update();
      save();
      if (msg) {
        close();
        notify(msg);
      }
    });
  action("seed", () => {
    v.seed = (v.seed + 1) % crops.length;
  });
  action("store", () => {
    v.store = !v.store;
  });
  action("repair", () => {
    const cost = serviceCost(v);
    if (v.money < cost) return "Saldo insuficiente";
    v.money -= cost;
    v.wear = 0;
    v.battery = v.hydraulic = 100;
    v.heat = 35;
    v.stall = false;
    return "Máquina revisada";
  });
  action("wash", () => {
    v.dirt = 0;
    return "Máquina limpia";
  });
  action("mill", () => {
    if (!mill(v)) return "Almacená 50 kg de trigo";
  });
  action("bake", () => {
    if (!bake(v)) return "Necesitás 40 kg de harina";
    return "Pan vendido · +$155";
  });
  action("sell", () => {
    let total = 0;
    v.stock.forEach((n, i) => (total += n * price(v, i)));
    v.stock.fill(0);
    v.money += total;
    return "Venta de existencias · $" + Math.round(total);
  });
  action("loan", () => {
    if (v.debt && v.money < 2200) return "Saldo insuficiente";
    v.money += v.debt ? -2200 : 2000;
    v.debt = !v.debt;
  });
  return update;
}
