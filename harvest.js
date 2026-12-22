import { specs, toolsDB, operation, builtin } from "./vehicleCatalog.js";
import { parcel } from "./gameState.js";
import { cells, work, refresh } from "./field.js";

const near = (v, p, test, r = 10) =>
  Object.entries(v.fleet).find(
    ([id, m]) =>
      id !== v.current &&
      test(m, id) &&
      Math.hypot(m.position[0] - p.x, m.position[2] - p.z) < r,
  )?.[1];
function unload(src, dest, amount) {
  if (
    !dest ||
    !src.load ||
    (dest.load &&
      (src.cargo !== dest.cargo || !!src.chopped !== !!dest.chopped))
  )
    return 0;
  const n = Math.min(src.load, dest.capacity - dest.load, amount);
  if (n <= 0) return 0;
  dest.chopped = !!src.chopped;
  dest.load += n;
  dest.cargo = src.cargo;
  src.load -= n;
  return n;
}
const cart = (m) => m.attached && [7, 8].includes(m.tool);
export function transfer(v, p, dt) {
  const op = operation(v),
    kind = specs[v.current].kind;
  v.unloading = false;
  if (kind === "combine" || kind === "chop") {
    const to = near(v, p, cart);
    v.unloading = !!unload(v, to, dt * 280);
    if (kind === "chop" && !to && Math.hypot(p.x - 23, p.z - 14) < 5) {
      v.goods.silage = (v.goods.silage || 0) + v.load;
      v.load = 0;
    }
  }
  if (!v.attached || !v.active || !v.power || v.off) return;
  if (cart(v)) {
    const src = near(v, p, (m, id) =>
      ["combine", "chop"].includes(specs[id].kind),
    );
    if (src) unload(src, v, dt * 300);
    v.unloading = !!unload(
      v,
      near(v, p, (m, id) => id === "truck"),
      dt * 850,
    );
  }
  if (op === 5) {
    const src = near(v, p, cart);
    if (!src?.load || src.chopped) return;
    let bag = v.bags.find(
      (b) => b[2] === src.cargo && Math.hypot(b[0] - p.x, b[1] - p.z) < 6,
    );
    if (!bag) {
      if (v.bags.length >= 30) return;
      bag = [p.x, p.z, src.cargo, 0];
      v.bags.push(bag);
    }
    const n = Math.min(src.load, dt * 600, 200000 - bag[3]);
    src.load -= n;
    bag[3] += n;v.unloading=n>0;
  }
  if (op === 6) {
    const dest = near(v, p, (m, id) => id === "truck") || near(v, p, cart);
    const b = v.bags.find((b) => Math.hypot(b[0] - p.x, b[1] - p.z) < 9);
    if (!b || !dest) return;
    const n = unload({ load: b[3], cargo: b[2] }, dest, dt * 480);
    b[3] -= n;
    if (b[3] <= 0) v.bags.splice(v.bags.indexOf(b), 1);
  }
}
export function perform(v, p, a) {
  const op = operation(v),
    spec = specs[v.current],
    tool = toolsDB[v.tool];
  if (v.pto || v.off || [4, 5, 6, 8].includes(op)) return 0;
  const width = builtin(v.current) >= 0 ? spec.width : tool.width;
  const front = op === 0 ? -3 : 3,
    x = p.x + Math.sin(a) * front,
    z = p.z + Math.cos(a) * front;
  if (op === 7) {
    for (const c of cells)
      if (
        (!v.land || v.land[parcel(c.x)]) &&
        (c.state === 0 || (c.state === 5 && [7, 8].includes(c.crop))) &&
        !c.baled &&
        Math.hypot(c.x - x, c.z - z) < 2.2 &&
        v.bales.length < 80
      ) {
        if (c.state === 5) {
          c.state = 0;
          refresh();
        }
        c.baled = true;
        v.bales.push([c.x, c.z, v.tool === 14 ? 1 : 0]);
        return 1;
      }
    return 0;
  }
  const n = work(x, z, op, v.capacity - v.load, v, width, a);
  if (op === 0 && n) {
    v.chopped = spec.kind === "chop";
    v.load += 10 * n;
  }
  return n;
}
export function mix(v, p) {
  const i = v.bales.findIndex((b) => Math.hypot(b[0] - p.x, b[1] - p.z) < 10);
  const grain = v.stock.findIndex((n) => n >= 10);
  if (i < 0 || grain < 0 || !(v.goods.silage >= 20))
    return "Acercá un mixer a un fardo con 20 kg de silaje y 10 kg de grano en silo.";
  const [b] = v.bales.splice(i, 1);
  v.goods.silage -= 20;
  v.stock[grain] -= 10;
  v.goods.feed = (v.goods.feed || 0) + (b[2] ? 90 : 60);
  return "Ración TMR lista para el ordeñe";
}
