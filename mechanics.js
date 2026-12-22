import { specs, toolsDB, operation, builtin } from "./vehicleCatalog.js";
export function mechanics(v, dt, driving, mud, soil) {
  const id = v.current,
    m = specs[id],
    speed = Math.abs(v.speed),
    moving = speed > 0.15;
  const working = v.active && v.attached && v.power;
  const pull = working && builtin(id) < 0 ? toolsDB[v.tool].hp / m.hp : 0;
  const strain = Math.max(1, pull);
  if (v.coldStart) {
    v.coldStart = false;
    v.cold = ["ih1468", "m4110", "mtz"].includes(id)
      ? v.day % 12 >= 9
        ? 5
        : 1.7
      : 0;
  }
  v.cold = Math.max(0, v.cold - dt);
  if (v.delay > 0) {
    v.delay -= dt;
    if (v.delay <= 0) v.active = !v.active;
  }
  v.hours += moving ? dt / 3600 : 0;
  const clock = v.hours * 3600;
  const hot = id === "mf1805";
  const load = (working ? 0.6 : 0) + pull * 0.55 + mud * 0.4 + v.load / 6000;
  v.heat = Math.max(
    32,
    Math.min(
      125,
      v.heat +
        dt *
          (moving && driving
            ? (hot ? 2.5 : 0.5) * load + 1.4 - (v.heat - 32) * 0.042
            : -3.4),
    ),
  );
  if (v.heat > 112) v.stall = true;
  if (v.heat < 85) v.stall = false;
  if (moving) {
    v.wear = Math.min(
      1,
      v.wear +
        dt *
          speed *
          (v.mode === 2 ? 0.00046 : 0.00028) *
          (1.55 - m.reliability * 0.01) *
          strain *
          (hot ? 1.6 : 1),
    );
    if (id === "f8000") {
      v.hydraulic = Math.max(8, v.hydraulic - dt * (working ? 1.2 : 0.2));
      v.battery = Math.max(0, v.battery - dt * (v.lights ? 1.6 : 0.65));
    }
    if (id === "mf135" && v.wear > 0.55)
      v.battery = Math.max(0, v.battery - dt);
  }
  v.flicker = v.battery < 40 && Math.sin(clock * 16) > 0.2;
  v.pto = id === "m4110" && working && clock % 7 > 5.4;
  v.off =
    v.stall ||
    v.cold > 0 ||
    v.battery <= 0 ||
    (id === "mf135" && v.wear > 0.6 && clock % 24 > 22);
  v.burn = m.burn * (1 + load * 0.24) * strain * (id === "fendt" ? 0.78 : 1);
  v.fuel = Math.max(
    0,
    v.fuel - dt * v.burn * (moving ? 0.006 : 0.0003) * (v.mode === 2 ? 1.6 : 1),
  );
  v.shake = id === "mtz" ? 2.3 : id === "fendt" || id === "raptor" ? 0.25 : 1;
  const grip =
    id === "quad"
      ? 0.05
      : id === "mtz"
        ? 0.35
        : m.traction === "4x2"
          ? 1.55
          : 0.8;
  const slide = Math.min(
    0.91,
    (mud * 0.34 + soil * 0.27) *
      grip *
      (v.dual ? 0.7 : 1) *
      (v.weight ? 0.87 : 1),
  );
  const cap = m.kind === "car" && soil > 0 ? 1 + 5 * (1 - mud) : m.kmh / 3.6;
  const lab = v.tool === 6 ? 6.7 : operation(v) === 2 ? 4.1 : 7;
  const top = (Math.min(working ? lab : 50, cap) * (1 - slide)) / strain;
  const jump =
    hot && speed % 2 < 0.23
      ? 0.61
      : id === "ih1468" && speed < 3
        ? 0.58 + 0.17 * Math.sin(clock * 12)
        : 1;
  const force =
    (Math.max(1.6, Math.min(8, (m.hp * 115) / m.kg)) * jump) / strain;
  return { force, top, slide };
}
export function serviceCost(v) {
  return Math.ceil(
    (v.wear * 250 +
      (100 - v.hydraulic) +
      (100 - v.battery) +
      Math.max(0, v.heat - 90)) *
      (["mtz", "pauny"].includes(v.current)
        ? 0.52
        : v.current === "m4110"
          ? 2
          : 1),
  );
}
export function diagnostic(v) {
  if (!v.current) return "";
  if (v.cold > 0) return "Arranque en frío · " + Math.ceil(v.cold) + " s";
  if (v.stall) return "Motor caliente · Detenete hasta 85 °C";
  if (v.off) return "Corte eléctrico · Revisá el taller";
  if (v.delay > 0) return "Hidráulica lenta";
  if (v.pto) return "Toma de fuerza interrumpida";
  if (
    v.active &&
    v.attached &&
    builtin(v.current) < 0 &&
    toolsDB[v.tool].hp > specs[v.current].hp
  )
    return "Potencia insuficiente · " + toolsDB[v.tool].hp + " HP requeridos";
  if (v.attached && [5, 6].includes(v.tool) && ![2, 4, 5].includes(v.seed))
    return "Elegí maíz, soja o girasol en Gestión";
  if (v.current === "jd8r")
    return (
      "8R · " + Math.round(v.burn || 0) + " L/h · " + Math.round(v.heat) + " °C"
    );
  return "";
}
