import {
  vehicles,
  toolsDB,
  builtin,
  compatibleModel,
  specs,
} from "./vehicleCatalog.js";
import { modes } from "./farm.js";
import { fields } from "./fieldsCatalog.js";
/** @typedef {{farm:string,player:string,avatar:number}} Profile */
/** @typedef {{position:number[],angle:number,paint:string,fuel:number,dirt:number,wear:number,capacity:number,load:number,cargo:number,tool:number,attached:boolean,active:boolean,power:boolean,lights:boolean,hold:boolean,heat:number,battery:number,hydraulic:number,dual:boolean,weight:boolean,chopped:boolean,hours:number}} Machine */
/** @typedef {{profile:Profile,mode:number,day:number,hour:number,stock:number[],current:string,assets:Record<string,{rent:number,used?:boolean}>,fleet:Record<string,Machine>,land:boolean[],owned:boolean,seeds:number,fertilizer:number,money:number,moisture:number,goods:Record<string,number>,flour:number,seed:number,store:boolean,debt:boolean,camera:number} & Omit<Machine,"position"|"angle"|"paint">} Farm */
/** @typedef {{position:{toArray:()=>number[],fromArray:(pos:number[])=>unknown},rotation:{y:number}}} Rig */
export const avatars = [
  ["Clásico", "#df7935"],
  ["Deportivo", "#3185bd"],
  ["Rural", "#738749"],
];
export const paints = ["#c83222", "#286956", "#3472b0", "#e19a29"];
export const machines = vehicles.map((m) => m.id);
export const implementsList = toolsDB.map((m) => m.id);
export const condition = {
  chopped: false,
  heat: 35,
  battery: 100,
  hydraulic: 100,
  dual: false,
  weight: false,
  hours: 0,
};
export const machineKeys = [
  "fuel",
  "dirt",
  "wear",
  "load",
  "capacity",
  "cargo",
  "tool",
  "attached",
  "active",
  "power",
  "lights",
  "hold",
  ...Object.keys(condition),
];
/** @returns {Machine} */
export function machine(id, paint = paints[0]) {
  return {
    position: [id === "combine" ? 4 : -6, 0, 24],
    angle: 0,
    ...condition,
    paint,
    fuel: 100,
    dirt: 0,
    wear: 0,
    capacity: specs[id]?.capacity || 600,
    load: 0,
    cargo: 0,
    tool: builtin(id) >= 0 ? builtin(id) : id === "combine" ? 0 : 1,
    attached: builtin(id) >= 0,
    active: false,
    power: false,
    lights: false,
    hold: false,
  };
}
export function resetMotion(v) {
  Object.assign(v, {
    speed: 0,
    steer: 0,
    accel: 0,
    pitch: 0,
    rough: 0,
    mud: 0,
    cruise: 0,
    gps: null,
    braking: false,
    park: false,
    selling: false,
    walking: false,
    delay: 0,
    cold: 0,
    stall: false,
    pto: false,
  });
}
/** @param {Farm} v @param {Rig} rig */
export function syncMachine(v, rig) {
  if (!v.current) return;
  const m = v.fleet[v.current];
  for (const key of machineKeys) m[key] = v[key];
  m.position = rig.position.toArray();
  m.angle = rig.rotation.y;
}
/** @param {Farm} v @param {number} i */
export function compatible(v, i) {
  return (
    !!v.current &&
    (builtin(v.current) === i || !!v.assets[implementsList[i]]) &&
    compatibleModel(v.current, i)
  );
}
/** @param {Farm} v @param {Rig} rig @param {string} id */
export function activate(v, rig, id) {
  syncMachine(v, rig);
  v.current = id;
  const m = v.fleet[id] || machine("combine");
  for (const key of machineKeys) v[key] = m[key];
  rig.position.fromArray(m.position);
  rig.rotation.y = m.angle;
  resetMotion(v);
  Object.assign(v, { coldStart: true });
}
/** @param {Profile} profile @param {number} mode @returns {Farm} */
export function newFarm(profile, mode) {
  const basic = mode === 0 || mode === 3;
  const m = machine("combine");
  m.attached = m.power = m.active = basic;
  const v = {
    ...m,
    profile,
    mode,
    day: 0,
    hour: 16.8,
    camera: 0,
    seed: 0,
    goods: {},
    flour: 0,
    stock: Array(9).fill(0),
    seeds: basic ? 400 : 0,
    fertilizer: basic ? 100 : 0,
    land: fields.map((_, i) => basic ? i < 4 : false),
    owned: basic,
    money: modes[mode].money,
    current: basic ? "combine" : "",
    fleet: basic ? { combine: m } : {},
    assets: {},
    debt: false,
    store: false,
    moisture: 0.16,
    contracts: [],
    mapId: profile.mapId || "riverbend",
    settings: { seasons: true, cropDamage: true, limeRequired: true, daysPerMonth: 3, timeScale: 1 },
  };
  delete v.position;
  delete v.angle;
  delete v.paint;
  if (basic)
    for (const k of ["combine", "header", "plow", "seeder"])
      v.assets[k] = { rent: 0 };
  resetMotion(v);
  return v;
}
export function parcel(x) {
  return Math.max(0, Math.min(3, Math.floor((x + 16) / 8)));
}
