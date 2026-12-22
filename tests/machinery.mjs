import assert from "node:assert/strict";
import { vehicles, specs, toolsDB } from "../vehicleCatalog.js";
import { newFarm, machine, compatible, activate } from "../gameState.js";
import { catalog, transact, equip } from "../shopSystem.js";
import { mechanics, serviceCost } from "../mechanics.js";
import { capture, validate } from "../saveManager.js";
const player = { farm: "Estancia", player: "Gero", avatar: 2 };
const v = newFarm(player, 3);
const rig = {
  position: {
    arr: [4, 0, 24],
    fromArray(p) {
      this.arr = p.slice();
    },
    toArray() {
      return this.arr.slice();
    },
  },
  rotation: { y: 0 },
};
const buy = (id, action = "buy") =>
  transact(
    v,
    rig,
    catalog.find((t) => t.id === id),
    action,
  );
for (const m of vehicles) {
  if (!v.assets[m.id]) buy(m.id);
  assert.ok(v.fleet[m.id]);
  assert.equal(v.current, m.id);
  assert.ok(Number.isFinite(mechanics(v, 0.016, 1, 0, 0).force));
}
for (const t of toolsDB) if (!v.assets[t.id]) buy(t.id);
assert.equal(Object.keys(v.assets).length, vehicles.length + toolsDB.length);
const rows = Array.from({ length: 320 }, () => ({
  state: 3,
  age: 1,
  crop: 8,
  fed: true,
}));
v.bags = [[3, 4, 1, 500]];
v.bales = [[5, 6, 1]];
const saved = JSON.parse(
  JSON.stringify(capture(v, rows, rig, { mark: 0, matrices: [] })),
);
validate(saved);
assert.deepEqual(saved.v.bags, v.bags);
assert.deepEqual(saved.v.bales, v.bales);
function power(id) {
  activate(v, rig, id);
  assert.ok(equip(v, 6));
  return mechanics(v, 0.016, 1, 0.7, 0.2).top;
}
assert.ok(power("m4110") < power("quad") * 0.2);
power("mf1805");
v.speed = 3;
for (let i = 0; i < 1600; i++) mechanics(v, 1 / 60, 1, 0.6, 0.4);
assert.ok(v.stall);
v.speed = 0;
for (let i = 0; i < 1000; i++) mechanics(v, 1 / 60, 0, 0, 0);
assert.ok(!v.stall);
activate(v, rig, "f8000");
equip(v, 1);
v.speed = 3;
for (let i = 0; i < 1500; i++) mechanics(v, 1 / 60, 1, 0.6, 0.4);
assert.ok(v.hydraulic < 90 && v.battery < 90);
activate(v, rig, "yaris");
assert.ok(!compatible(v, 4));
activate(v, rig, "hilux");
assert.ok(compatible(v, 4) && !compatible(v, 7));
activate(v, rig, "mtz");
v.wear = 0.5;
const cheap = serviceCost(v);
activate(v, rig, "m4110");
v.wear = 0.5;
assert.ok(cheap < serviceCost(v));
console.log(
  vehicles.length + " vehicles, " + toolsDB.length + " implements OK",
);
