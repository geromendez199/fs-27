import { vehicles, toolsDB, specs, builtin } from "./vehicleCatalog.js";
import {
  machine,
  machines,
  implementsList,
  activate,
  compatible,
  paints,
} from "./gameState.js";
import { fields } from "./fieldsCatalog.js";
/** @typedef {{id:string,name:string,cost:number,group:string,detail:string}} Item */
/** @type {Item[]} */
export const catalog = [...vehicles, ...toolsDB]
  .map((m) => ({
    id: m.id,
    name: m.brand + " " + m.model,
    group: m.group,
    cost: m.cost,
    detail:
      m.trait +
      " · " +
      m.hp +
      " HP" +
      ("kmh" in m
        ? " · " + m.kmh + " km/h · " + m.traction + " · " + m.burn + " L/h"
        : " requeridos") +
      " · " +
      m.kg +
      " kg" +
      (m.width ? " · " + m.width + " m" : "") +
      (m.capacity ? " · Cap. " + m.capacity : "") +
      " · Fiabilidad " +
      m.reliability +
      "%",
  }))
  .concat(
    [
      ["seeds", "Semillas", 85, "Insumos", "200 dosis"],
      ["fertilizer", "Fertilizante", 60, "Insumos", "100 dosis"],
      ["fuel", "Combustible", 20, "Insumos", "Llenar el tanque activo"],
      ...fields.map((field) => [field.id, field.name, field.price, "Campos", `${field.zone} · ${field.hectares} ha · ${field.crop} · ${field.state}`]),
    ].map(([id, name, cost, group, detail]) => ({
      id: String(id),
      name: String(name),
      cost: Number(cost),
      group: String(group),
      detail: String(detail),
    })),
  );
/** @param {import("./gameState.js").Farm} v @param {Item} item */
export function quote(v, item) {
  const buy = Math.round(item.cost * (v.mode === 2 ? 1.15 : 1));
  return {
    buy,
    initial: Math.ceil(buy * 0.06),
    daily: Math.ceil(buy * 0.018),
    sell: Math.floor(
      buy *
        (v.assets[item.id]?.used ? 0.31 : 0.65) *
        (1 - 0.5 * (v.fleet[item.id]?.wear || 0)),
    ),
  };
}
/** @param {import("./gameState.js").Farm} v @param {number} i */
export function equip(v, i) {
  if (!compatible(v, i)) return false;
  if (v.load && v.tool !== i && [4, 7, 8].includes(v.tool)) return false;
  if (
    [4, 7, 8].includes(i) &&
    Object.entries(v.fleet).some(
      ([id, m]) => id !== v.current && m.attached && m.tool === i && m.load,
    )
  )
    return false;
  for (const [id, m] of Object.entries(v.fleet))
    if (id !== v.current && m.tool === i && builtin(id) !== i)
      m.attached = m.active = m.power = false;
  if (specs[v.current].kind === "tractor" || specs[v.current].kind === "pickup")
    v.capacity = [4, 7, 8].includes(i)
      ? toolsDB[i].capacity
      : Math.max(600, v.load);
  v.tool = i;
  v.attached = v.power = v.active = true;
  return true;
}
/** @param {import("./gameState.js").Farm} v */
export function fees(v) {
  return Object.values(v.assets).reduce((n, a) => n + a.rent, 0);
}
/** @param {import("./gameState.js").Farm} v @param {import("./gameState.js").Rig} rig @param {Item} item @param {'buy'|'rent'|'sell'|'use'|'used'} action */
export function transact(v, rig, item, action, paint = "") {
  const { id, name, group } = item,
    vehicle = machines.includes(id),
    tool = implementsList.indexOf(id);
  const { buy, initial, daily, sell } = quote(v, item);
  const asset = v.assets[id],
    lot = Number(id.slice(3)) - 1;
  if (
    action === "sell" &&
    [4, 7, 8].includes(tool) &&
    [v, ...Object.values(v.fleet)].some(
      (m) => m.tool === tool && m.attached && m.load > 0,
    )
  )
    return "Descargá primero";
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
        if (
          m.tool === tool &&
          builtin(
            m === v
              ? v.current
              : Object.keys(v.fleet).find((k) => v.fleet[k] === m),
          ) !== tool
        )
          m.attached = m.power = m.active = false;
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
    cost = rental ? initial : action === "used" ? Math.round(buy * 0.48) : buy;
  if (
    action === "used" &&
    (!vehicle || specs[id].kind !== "tractor" || item.cost > 4400)
  )
    return "Usado no disponible";
  if (asset || (group === "Campos" && v.land[lot])) return "Ya adquirido";
  if (rental && !vehicle && tool < 0) return "Alquiler no disponible";
  if (v.money < cost) return "Saldo insuficiente";
  if (id === "fuel" && (!v.current || v.fuel >= 100))
    return "No hay un tanque para llenar";
  v.money -= cost;
  if (vehicle || tool >= 0) {
    v.assets[id] = { rent: rental ? daily : 0 };
    if (vehicle) {
      const m = (v.fleet[id] = machine(id, paint || specs[id].paint));
      if (action === "used") {
        m.wear = 0.48;
        m.dirt = 0.37;
        m.hydraulic = 68;
        v.assets[id].used = true;
      }
      for (
        let n = 0;
        n < 50 &&
        Object.values(v.fleet).some(
          (o) =>
            o !== m &&
            Math.hypot(
              o.position[0] - m.position[0],
              o.position[2] - m.position[2],
            ) < 6,
        );
        n++
      )
        m.position = [-30 + (n % 10) * 6, 0, 32 + Math.floor(n / 10) * 6];

      activate(v, rig, id);
    } else equip(v, tool);
  } else if (group === "Campos") {
    v.land[lot] = true;
    v.owned = true;
  } else if (id === "fuel") v.fuel = 100;
  else v[id] += id === "seeds" ? 200 : 100;
  return name + (rental ? " en alquiler" : " · compra realizada");
}
