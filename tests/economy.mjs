import assert from "node:assert/strict";
import { recipes, produce } from "../production.js";
import { price, mill, bake } from "../farm.js";
import { advance, climate } from "../climate.js";
let v = {
  money: 1000,
  stock: [50, 12, 20, 0],
  goods: {},
  flour: 0,
  day: 0,
  hour: 16,
  cargo: 0,
};
assert.equal(produce(v, recipes[1]), false);
assert.ok(produce(v, recipes[0]));
assert.ok(produce(v, recipes[1]));
assert.ok(produce(v, recipes[2]));
assert.equal(v.stock[1], 0);
assert.equal(v.money, 949);
assert.ok(mill(v));
assert.ok(!mill(v));
assert.ok(bake(v));
assert.equal(v.money, 1104);
assert.ok(produce(v, recipes.at(-1)));
const initial = price(v);
advance(v, 72);
assert.equal(v.money, 609);
assert.notEqual(price(v), initial);
assert.equal(climate(v).season, 1);
advance(v, 216);
assert.equal(climate(v).season, 0);
console.log("OK");
import { guide, startRow } from "../guidance.js";
const rig = { position: { x: 1, z: 23 }, rotation: { y: 0 } };
Object.assign(v, { attached: true, owned: true, capacity: 600, load: 0 });
startRow(v, rig);
assert.ok(guide(v, rig.position, 0) < 0);
rig.position.z = -23;
assert.equal(guide(v, rig.position, 0), 0);
assert.equal(v.park, true);
