import { localBridge } from "./localLink.js";
// Each map has one stable rendezvous ID. The browser that claims it owns the simulation.
const regions = [
  "Las Rosas",
  "El Trébol",
  "San Pedro",
  "La Aurora",
  "Los Álamos",
  "El Sauce",
  "La Esperanza",
  "La Laguna",
];
const crops = ["Trigo", "Cebada", "Maíz", "Arroz"];
export const maps = Array.from({ length: 32 }, (_, i) => ({
  id: i + 1,
  name: regions[i % 8] + " · " + (1 + Math.floor(i / 8)),
  crop: Math.floor(i / 8),
  label: crops[Math.floor(i / 8)],
  day: (i % 4) * 3,
  hour: 8 + (i % 8) * 1.25,
}));
export function roomLink(id) {
  return location.origin + location.pathname + "#mapa=" + id;
}
export function openRoom(map, events) {
  if (!maps.includes(map)) throw Error("Mapa inválido");
  const id = "fs27-geromendez199-v1-map-" + map.id;
  let peer,
    guest,
    closed = false,
    host = false,
    started = false,
    retry=0,deadline;
  const local = localBridge(id, listen);
  const api = {
    map,
    get hosting() {
      return host;
    },
    get connected() {
      return !!guest?.open;
    },
    send(data) {
      if (guest?.open && guest.dataChannel?.bufferedAmount < 64000)
        guest.send(data);
    },
    close() {
      closed = true;
      clearTimeout(deadline);
      guest?.close();
      local?.close();
      peer?.destroy();
    },
  };
  function fail(message) {
    if (closed) return;
    api.close();
    events.error(message);
  }
  function ready() {
    if (closed || started) return;
    clearTimeout(deadline);
    started = true;
    events.ready(api);
  }
  function listen(c) {
    let rejected = false;
    c.on("open", () => {
      if (closed) return c.close();
      if (host && guest && guest !== c) {
        rejected = true;
        c.send({ type: "full" });
        setTimeout(() => c.close(), 600);
        return;
      }
      guest = c;
      if (host) {
        c.send({ type: "ready" });
        events.count(2);
      }
    });
    c.on("data", (msg) => {
      if (closed || rejected || guest !== c || !msg) return;
      if (!host&&(!started||msg.type==="ready"||msg.type==="full")) {
        if (msg.type === "full")
          return fail("Mapa completo (2/2). Elegí otro mapa.");
        if (msg.type === "ready") {
          retry=0;clearTimeout(deadline);ready();
          events.count(2);
        }
        return;
      }
      events.receive(msg);
    });
    function end() {
      if (closed || rejected || guest !== c) return;
      guest = null;
      if (host) events.count(1);
      else if(started&&retry++<2){
        events.count(1)
        clearTimeout(deadline)
        deadline=setTimeout(()=>fail("No se pudo recuperar la conexión."),12000)
        setTimeout(()=>{
          if(closed||guest)return
          const reconnect=()=>{if(!closed&&!guest){if(peer&&!peer.destroyed)listen(peer.connect(id,{reliable:true,serialization:"json"}));else start(false)}}
          if(local)local.find(listen,reconnect);else reconnect()
        },1150)
      }else fail("La conexión terminó. Volvé a elegir un mapa.");
    }
    c.on("close", end);
    c.on("error", end);
  }
  function start(owner) {
    if (closed) return;
    host = owner;
    const p = (peer = owner ? new Peer(id) : new Peer());
    p.on("connection", (c) => {
      if (p === peer && host) listen(c);
      else c.close();
    });
    p.on("open", () => {
      if (closed || p !== peer) return;
      if(started&&owner)return;
      if (owner) {
        local?.host();
        ready();
        events.count(1);
      } else listen(p.connect(id, { reliable: true, serialization: "json" }));
    });
    p.on("error", (e) => {
      if (closed || p !== peer) return;
      if (owner && e.type === "unavailable-id") {
        peer = null;
        p.destroy();
        host = false;
        if (local) local.find(listen, () => start(false));
        else start(false);
        return;
      }
      if (started && host && ["peer-unavailable", "webrtc"].includes(e.type))
        return;
      fail("No se pudo conectar. Probá otra red o mapa.");
    });
    p.on("disconnected", () => {
      if (p === peer && !closed&&!p.destroyed)
        setTimeout(()=>{if(!closed&&peer===p&&p.disconnected&&!p.destroyed)p.reconnect()},900);
    });
  }
  deadline = setTimeout(
    () => fail("Tiempo de conexión agotado. Probá otra red."),
    20000,
  );
  try {
    start(true);
  } catch {
    fail("WebRTC no está disponible en este navegador.");
  }
  return api;
}
