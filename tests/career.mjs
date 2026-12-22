import assert from "node:assert/strict";
import { newFarm, activate, paints } from "../gameState.js";
import { catalog, fees, transact, quote } from "../shopSystem.js";
import {
  capture,
  migrate,
  validate,
  importBackup,
  read,
  create,
  list,
} from "../saveManager.js";
globalThis.localStorage = {
  getItem(key) {
    return this[key] ?? null;
  },
  setItem(key, value) {
    this[key] = value;
  },
};
const profile = { farm: "El Norte", player: "Salomé", avatar: 2 };
const rig = {
  position: {
    coords: [4, 0, 24],
    fromArray(a) {
      this.coords = a.slice();
    },
    toArray() {
      return this.coords.slice();
    },
  },
  rotation: { y: 0.91 },
};
const cells = Array.from({ length: 320 }, () => ({
  state: 3,
  age: 2,
  crop: 2,
  fed: true,
}));
const tracks = { mark: 0, matrices: [] };
let v = newFarm(profile, 0);
const run = (id, action) =>
  transact(
    v,
    rig,
    catalog.find((t) => t.id === id),
    action,
    paints[2],
  );
v.load = 100;
run("combine", "sell");
assert.equal(v.current, "combine");
v.fuel = 62;
v.dirt = 0.3;
run("tractor", "buy");
assert.equal(v.money, 600);
assert.equal(v.fleet.combine.fuel, 62);
assert.equal(v.fleet.tractor.paint, paints[2]);
run("sprayer", "buy");
assert.equal(v.money, 600);
run("sprayer", "rent");
assert.ok(fees(v) > 0);
assert.equal(v.tool, 3);
v.wear = 0.43;
rig.position.coords = [-4, 0, 8];
const id = create(capture(v, cells, rig, tracks));
run("sprayer", "sell");
assert.equal(fees(v), 0);
assert.ok(!v.attached);
activate(v, rig, "combine");
assert.equal(v.dirt, 0.3);
assert.equal(v.load, 100);
assert.equal(rig.rotation.y, 0.91);
assert.equal(v.fleet.tractor.wear, 0.43);
run("tractor", "sell");
assert.ok(!v.assets.tractor);
const copy = importBackup(JSON.stringify(read(id)));
assert.notEqual(id, copy);
assert.deepEqual(read(copy).v, read(id).v);
assert.deepEqual(read(id).v.fleet.tractor.position, [-4, 0, 8]);
assert.equal(read(id).field[0][3], true);
const bad = read(id);
bad.v.fleet.tractor.fuel = null;
assert.throws(() => importBackup(JSON.stringify(bad)));
assert.equal(list().length, 2);
const data = {
  v: { money: 209, owned: true, mode: 0, capacity: 900, load: 160 },
  pos: [1, 0, 2],
  angle: 0.3,
  field: cells.map((c) => [c.state, c.age, c.crop]),
};
localStorage.setItem("fs27-v1", JSON.stringify(data));
assert.equal(list().length, 3);
assert.equal(read("old0").v.fleet.combine.load, 160);
assert.equal(list().length, 3);
assert.ok(localStorage.getItem("fs27-v1"));
v = newFarm(profile, 2);
assert.equal(Object.keys(v.fleet).length, 0);
assert.ok(quote(v, catalog[0]).buy > catalog[0].cost);
run("lot1", "buy");
assert.ok(v.land[0] && !v.land[1]);
const cash = v.money;
run("lot1", "buy");
assert.equal(v.money, cash);
console.log("OK: career, migration, fleet, rental, parcels, backup validation");
