import { newFarm } from "./gameState.js";
import { cells, work, applyPlots } from "./field.js";
import { price } from "./farm.js";
import { rig } from "./vehicle.js";

export function session(room) {
  const { map, hosting } = room;
  const v = newFarm(
    {
      farm: map.name,
      player: hosting ? "Jugador 1" : "Jugador 2",
      avatar: hosting ? 0 : 1,
    },
    0,
  );
  v.land.fill(true);
  v.day = map.day;
  v.hour = map.hour;
  v.money = 0;
  v.seed = map.crop;
  v.seeds = v.fertilizer = 10000;
  v.fleet.combine.position[0] = hosting ? 4 : -4;
  v.fleet.combine.paint = hosting ? "#c83222" : "#3472b0";
  v.assets.sprayer = { rent: 0 };
  v.coop = true;
  const field = cells.map(({ x, z }) => {
    const zone = (Math.floor((x + 16) / 8) + (map.id % 4)) % 4;
    const edge = map.id % 8;
    const bare = zone === 0 && z < edge * 4 - 9;
    return [bare ? 0 : 5, 0, map.crop, false];
  });
  return { v, field, tracks: { mark: 0, matrices: [] } };
}
export function validPose(d) {
  return (
    d &&
    [d.x, d.z, d.a, d.speed].every(Number.isFinite) &&
    Math.max(Math.abs(d.x), Math.abs(d.z)) <= 65 &&
    Math.abs(d.speed) <= 16 &&
    Math.abs(d.a) < 1e6 &&
    Number.isInteger(d.tool) &&
    d.tool >= 0 &&
    d.tool < 4 &&
    typeof d.down === "boolean" &&
    typeof d.walk === "boolean"&&(!d.walk||([d.parkX,d.parkZ,d.parkA].every(Number.isFinite)&&Math.max(Math.abs(d.parkX),Math.abs(d.parkZ))<66))
  );
}
// The host applies both players' work. Clients never send balances or plot mutations.
export function sync(room, v) {
  let last = 0,
    lastField = 0,
    other = null,
    previous = null;
  let shown=null,echo=0,latency=0
  const guest = {coop:true,
    capacity: 600,
    load: 0,
    cargo: 0,
    seed: room.map.crop,
    seeds: 10000,
    fertilizer: 10000,
  };
  function receive(msg) {
    if (!validPose(msg.pose)) return;
    const raw=msg.pose
    if(Number.isFinite(msg.stamp))echo=msg.stamp
    const rtt=performance.now()-msg.echo
    if(msg.echo>0&&rtt>=0&&rtt<10000)latency=Math.round(latency?latency*.78+rtt*.22:rtt)
    other={...raw,name:typeof raw.name==="string"?raw.name.slice(0,18):"Jugador",avatar:[0,1,2].includes(raw.avatar)?raw.avatar:0}
    if(!shown||shown.walk!==other.walk||Math.hypot(shown.x-other.x,shown.z-other.z)>8)shown={...other}
    else {const {x,z,a}=shown;Object.assign(shown,other,{x,z,a})}
    if (room.hosting) {
      const { x, z, a, down, speed, tool, walk } = other;
      if (
        !walk &&
        down &&
        Math.abs(speed) > 0.05 &&
        previous &&
        Math.hypot(x - previous.x, z - previous.z) > 0.01
      ) {
        const offset = tool ? 3 : -3;
        const n = work(
          x + Math.sin(a) * offset,
          z + Math.cos(a) * offset,
          tool,
          guest.capacity - guest.load,
          guest,
        );
        if (!tool) guest.load += 10 * n;
      }
      if (
        !walk &&
        Math.hypot(x - 23, z - 14) < 4.5 &&
        Math.abs(speed) < 0.2 &&
        guest.load
      ) {
        v.money += guest.load * price(v, guest.cargo);
        guest.load = 0;
      }
      previous = other;
    } else {
      if (
        ![msg.hour, msg.day, msg.money, msg.load].every(Number.isFinite) ||
        msg.hour < 0 ||
        msg.hour >= 24 ||
        !Number.isInteger(msg.day) ||
        msg.day < 0 ||
        msg.day > 100000 ||
        msg.load < 0 ||
        msg.load > 600
      )
        return;
      v.hour = msg.hour;
      v.day = msg.day;
      v.money = msg.money;
      v.load = msg.load;
      v.cargo = room.map.crop;
      if (typeof msg.plots === "string") applyPlots(msg.plots);
    }
  }
  return {
    receive,
    get other() {
      return shown;
    },
    get latency(){return latency},
    step(dt){
      if(!shown)return
      const q=1-Math.exp(-17*dt)
      shown.x+=(other.x-shown.x)*q;shown.z+=(other.z-shown.z)*q
      const turn=other.a-shown.a
      shown.a+=Math.atan2(Math.sin(turn),Math.cos(turn))*q
    },
    clear() {
      shown=other = previous = null;echo=latency=0;
      guest.load = 0;
      lastField = 0;
    },
    send(now, walker) {
      if (!room.connected || now - last < 65) return;
      last = now;
      const actor = walker || rig;
      const pose = {
        x: actor.position.x,
        z: actor.position.z,
        a: actor.rotation.y,
        speed: v.speed,
        tool: v.tool,
        down: !!(v.active && v.power && v.attached),
        walk: !!walker,name:v.profile.player,avatar:v.profile.avatar,lights:!!v.lights,beacon:!!v.beacon,attached:!!v.attached,lowered:!!v.active,power:!!v.power,
      };
      if (walker) {
        pose.parkX = rig.position.x;
        pose.parkZ = rig.position.z;
        pose.parkA = rig.rotation.y;
      }
      const state = { pose,stamp:performance.now(),echo };
      if (room.hosting) {
        Object.assign(state, {
          money: v.money,
          day: v.day,
          hour: v.hour,
          load: guest.load,
        });
        if (now - lastField > 200) {
          lastField = now;
          state.plots = cells
            .map((c) =>
              String.fromCharCode(
                65 + c.state + 6 * (c.crop || 0) + (c.fed ? 24 : 0),
              ),
            )
            .join("");
        }
      }
      room.send(state);
    },
  };
}
