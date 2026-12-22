import {
  machine,
  machines,
  implementsList,
  activate,
  compatible,
  paints,
} from "./gameState.js";
/** @typedef {{id:string,name:string,cost:number,group:string,detail:string}} Item */
/** @type {Item[]} */
export const catalog = [
  [
    "combine",
    "Cosechadora M27",
    7200,
    "Vehículos",
    "Tolva de 600 kg · requiere cabezal",
  ],
  ["tractor", "Tractor T160", 3900, "Vehículos", "Ágil para labores traseras"],
  ["header", "Cabezal", 850, "Implementos", "Solo para cosechadora"],
  ["plow", "Arado", 540, "Implementos", "Preparación del suelo"],
  ["seeder", "Sembradora", 850, "Implementos", "Una dosis por celda"],
  ["sprayer", "Pulverizadora", 650, "Implementos", "Acelera el crecimiento"],
  [
    "trailer",
    "Remolque",
    1250,
    "Implementos",
    "Retira hasta 600 kg del silo para vender",
  ],
  ["seeds", "Semillas", 85, "Insumos", "200 dosis"],
  ["fertilizer", "Fertilizante", 60, "Insumos", "100 dosis"],
  ["fuel", "Combustible", 20, "Insumos", "Llenar el tanque activo"],
  ...[1, 2, 3, 4].map((n) => [
    "lot" + n,
    "Parcela " + n,
    620,
    "Campos",
    "Franja " + n + " de oeste a este · 320 m²",
  ]),
].map(([id, name, cost, group, detail]) => ({
  id: String(id),
  name: String(name),
  cost: Number(cost),
  group: String(group),
  detail: String(detail),
}));
/** @param {import("./gameState.js").Farm} v @param {Item} item */
export function quote(v, item) {
  const buy = Math.round(item.cost * (v.mode === 2 ? 1.15 : 1));
  return {
    buy,
    initial: Math.ceil(buy * 0.06),
    daily: Math.ceil(buy * 0.018),
    sell: Math.floor(buy * 0.65 * (1 - 0.5 * (v.fleet[item.id]?.wear || 0))),
  };
}
/** @param {import("./gameState.js").Farm} v @param {number} i */
export function equip(v, i) {
  if (!compatible(v, i)) return false;
  for (const [id, m] of Object.entries(v.fleet))
    if (id !== v.current && m.tool === i)
      m.attached = m.active = m.power = false;
  v.tool = i;
  v.attached = v.power = v.active = true;
  return true;
}
/** @param {import("./gameState.js").Farm} v */
export function fees(v) {
  return Object.values(v.assets).reduce((n, a) => n + a.rent, 0);
}
/** @param {import("./gameState.js").Farm} v @param {import("./gameState.js").Rig} rig @param {Item} item @param {'buy'|'rent'|'sell'|'use'} action */
export function transact(v, rig, item, action, paint = paints[0]) {
  const { id, name, group } = item,
    vehicle = machines.includes(id),
    tool = implementsList.indexOf(id);
  const { buy, initial, daily, sell } = quote(v, item);
  const asset = v.assets[id],
    lot = Number(id.slice(3)) - 1;
  if (action === "sell") {
    if (!asset) return "Ya no está disponible";
    if (vehicle && (v.current === id ? v.load : v.fleet[id].load) > 0)
      return "Descargá la tolva primero";
    if (!asset.rent) v.money += sell;
    delete v.assets[id];
    if (vehicle) {
      if (v.current === id)
        activate(v, rig, machines.find((k) => v.assets[k]) || "");
      delete v.fleet[id];
    } else {
      for (const m of [v, ...Object.values(v.fleet)])
        if (m.tool === tool) m.attached = m.power = m.active = false;
    }
    return asset.rent ? "Alquiler finalizado" : "Venta realizada";
  }
  if (action === "use") {
    if (!asset) return "Equipo no disponible";
    if (vehicle) activate(v, rig, id);
    else if (!equip(v, tool)) return "Necesitás un vehículo compatible";
    return name + " en uso";
  }
  const rental = action === "rent",
    cost = rental ? initial : buy;
  if (asset || (group === "Campos" && v.land[lot])) return "Ya adquirido";
  if (rental && !vehicle && tool < 0) return "Alquiler no disponible";
  if (v.money < cost) return "Saldo insuficiente";
  if (id === "fuel" && (!v.current || v.fuel >= 100))
    return "No hay un tanque para llenar";
  v.money -= cost;
  if (vehicle || tool >= 0) {
    v.assets[id] = { rent: rental ? daily : 0 };
    if (vehicle) {
      v.fleet[id] = machine(id, paint);
      activate(v, rig, id);
    } else equip(v, tool);
  } else if (group === "Campos") {
    v.land[lot] = true;
    v.owned = true;
  } else if (id === "fuel") v.fuel = 100;
  else v[id] += id === "seeds" ? 200 : 100;
  return name + (rental ? " en alquiler" : " · compra realizada");
}
