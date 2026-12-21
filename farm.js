import { operations } from "./production.js";
export const crops = ["Trigo", "Cebada", "Maíz", "Arroz"];
export const modes = [
  { name: "Nuevo granjero", money: 250, owned: true },
  { name: "Encargado", money: 6000, owned: false },
  { name: "Desde cero", money: 100, owned: false },
  { name: "Sandbox", money: 999999, owned: true },
];
export function price(v, crop = v.cargo) {
  return (
    Math.round(
      [2, 1.8, 2.4, 3][crop] *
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
export function snapshot(v, cells, rig) {
  return {
    version: 2,
    v: { ...v, gps: null, cruise: 0 },
    pos: rig.position.toArray(),
    angle: rig.rotation.y,
    field: cells.map((c) => [c.state, c.age, c.crop || 0]),
  };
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
      Math.ceil(v.wear * 250);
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
    $("land").hidden = v.owned;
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
    const cost = Math.ceil(v.wear * 250);
    if (v.money < cost) return "Saldo insuficiente";
    v.money -= cost;
    v.wear = 0;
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
  action("land", () => {
    if (v.money < 1800) return "Falta capital · Podés pedir un préstamo";
    v.money -= 1800;
    v.owned = true;
    return "Campo adquirido";
  });
  action("loan", () => {
    if (v.debt && v.money < 2200) return "Saldo insuficiente";
    v.money += v.debt ? -2200 : 2000;
    v.debt = !v.debt;
  });
  const selector = $("mode");
  modes.forEach(({ name }, i) =>
    selector.add(new Option(name, i, false, i === v.mode)),
  );
  $("switch").onclick = () => {
    save();
    localStorage.setItem("fs27-slot", selector.value);
    location.reload();
  };
  return update;
}
