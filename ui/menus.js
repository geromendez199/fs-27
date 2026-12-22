import {inspect} from "./showroom.js"
import { specs } from "../vehicleCatalog.js";
import { maps } from "../rooms.js";
import { avatars, paints } from "../gameState.js";
import { read, list, importBackup, validName } from "../saveManager.js";
import { catalog, quote, fees, transact } from "../shopSystem.js";
import { seasons } from "../climate.js";
import { modes } from "../farm.js";
import { deviceProfile, profileLabel } from "../deviceProfile.js";
import { fields } from "../fieldsCatalog.js";
import { createContracts, acceptContract } from "../contracts.js";
import { mapsCatalog } from "../mapsCatalog.js";
const $ = (id) => document.getElementById(id);
function node(tag, text = "", cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function button(label, fn, cls = "") {
  const el = node("button", label, cls);
  el.onclick = fn;
  return el;
}
const money = (n) => "$" + Math.round(n).toLocaleString("es-AR");
const modeInfo = [
  "Tres parcelas, cosechadora, silo y ayudas. $4.500",
  "Elegí tu tierra y equipo desde cero con $24.000",
  "Solo $950. Mayor consumo y desgaste, precios de venta más bajos.",
  "Equipo y capital para experimentar sin apuro.",
];
export function menus({ start, load, settings, apply, join }) {
  const home = $("home"),
    panel = $("panel");
  let saves = [];
  function show(title) {
    panel.replaceChildren();
    const row = node("div", "", "line");
    row.append(node("h2", title), button("Volver", main));
    panel.append(row);
    home.classList.remove("landing");
    home.scrollTop = 0;
  }
  function main() {
    home.hidden = false;
    home.classList.add("landing");
    panel.replaceChildren();
    try {
      saves = list();
    } catch {
      panel.append(
        node("p", "Activá el almacenamiento del navegador para guardar."),
      );
    }
    if (saves.length)
      panel.append(button("Continuar", () => load(saves[0].id), "primary"));
    panel.append(
      button("Nueva partida", wizard, saves.length ? "" : "primary"),
      button("Cargar partida", library),
      button("Cooperativo · 2 jugadores", lobby),
      button("Ajustes", preferences),
    );
  }
  function lobby() {
    show("Mapas públicos");
    const status = node(
      "p",
      "Dos plazas por mapa. La primera persona aloja la sesión y la segunda se une. Sin guardado. WebRTC comparte datos de conexión con el otro jugador.",
    );
    const grid = node("div", "", "rooms");
    let pending;
    panel.querySelector("button").onclick = () => {
      pending?.close();
      main();
    };
    const nickname=node("input"),look=node("select")
    nickname.placeholder="Nombre público (opcional)";nickname.maxLength=18;nickname.setAttribute("aria-label","Nombre público")
    look.setAttribute("aria-label","Aspecto")
    avatars.forEach(([s],i)=>look.add(new Option(s,i)))
    panel.append(status,nickname,look,grid);
    const invite = Number(location.hash.split("mapa=")[1]);
    for (const m of [...maps].sort(
      (a, b) => Number(b.id === invite) - Number(a.id === invite),
    )) {
      const b = button(
        m.id + " · " + m.name,
        () => {
          if (pending) return;
          status.textContent = "Conectando a " + m.name + "…";
          home.scrollTop = 0;
          pending = join(m, (msg) => {
            status.textContent = msg;
            pending = null;
          },{player:nickname.value.trim(),avatar:Number(look.value)});
        },
        m.id === invite ? "primary" : "",
      );
      b.append(node("small", m.label + " · " + seasons[Math.floor(m.day / 3)]));
      grid.append(b);
    }
  }
  function wizard() {
    show("Nueva partida");
    const form = node("form");
    form.innerHTML =
      '<label>Granja<input required maxlength="32" name="farm" placeholder="El Molino" autocomplete="off"></label><label>Jugador<input required maxlength="32" name="player" placeholder="Tu nombre" autocomplete="off"></label><label>Mapa<select name="map"></select></label><label>Aspecto</label><div class="choices"></div><label>Modo<select name="mode"></select></label><p></p><button class="primary">Crear partida</button>';
    let avatar = 0;
    const choices = form.querySelector(".choices"),
      mode = form.elements.mode,
      mapSelect = form.elements.map;
    mapsCatalog.forEach((map) => mapSelect.add(new Option(`${map.name} · ${map.region}`, map.id)));
    avatars.forEach(([name, color], i) => {
      const b = button(
        name,
        () => {
          avatar = i;
          Array.from(choices.children).forEach((e, j) =>
            e.classList.toggle("chosen", i === j),
          );
        },
        i ? "" : "chosen",
      );
      b.type = "button";
      b.style.setProperty("--cloth", color);
      choices.append(b);
    });
    modes.forEach((m) => mode.add(new Option(m.name)));
    mode.onchange = () =>
      (form.querySelector("p").textContent = modeInfo[mode.selectedIndex]);
    mode.onchange();
    form.onsubmit = (e) => {
      e.preventDefault();
      const { farm, player } = form.elements;
      for (const input of [farm, player])
        if (!validName(input.value)) {
          input.focus();
          input.value = "";
          input.reportValidity();
          return;
        }
      start(
        { farm: farm.value.trim(), player: player.value.trim(), avatar, mapId: mapSelect.value },
        mode.selectedIndex,
      );
    };
    panel.append(form);
  }
  function library() {
    show("Cargar partida");
    const file = node("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.hidden = true;
    const status = node("p");
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        if (f.size > 2000000) throw Error();
        importBackup(await f.text());
        saves = list();
        library();
      } catch {
        status.textContent =
          "No se pudo importar. Revisá el archivo y el espacio disponible.";
      } finally {
        file.value = "";
      }
    };
    panel.append(
      file,
      button("Importar respaldo JSON", () => file.click()),
      status,
    );
    if (!saves.length)
      status.textContent = "Todavía no hay partidas guardadas.";
    for (const { id, v, date } of saves) {
      const row = node("div", "", "slot");
      const b = button(v.profile.farm, () => load(id));
      b.append(
        node(
          "small",
          (id.startsWith("old") ? "Anterior" : "Partida " + id) +
            " · " +
            v.profile.player +
            " · " +
            modes[v.mode].name,
        ),
        node(
          "small",
          money(v.money) +
            " · " +
            seasons[Math.floor(v.day / 3) % 4] +
            " " +
            clock(v.hour) +
            " · " +
            (date ? new Date(date).toLocaleString("es-AR") : "Migrada"),
        ),
      );
      row.append(
        b,
        button("JSON", () => download(id)),
      );
      panel.append(row);
    }
  }
  function preferences() {
    show("Ajustes");
    const box = node("div");
    box.innerHTML =
      '<label>Calidad gráfica<select id="quality"><option value="auto">Auto</option><option value="save">Ahorro</option><option value="medium">Medio</option><option value="high">Alto</option><option value="ultra">Ultra</option></select></label><label>Volumen general<input id="volume" type="range" min="0" max="100"></label><label>Volumen motor<input id="engineVolume" type="range" min="0" max="100"></label><label>Volumen ambiente<input id="ambientVolume" type="range" min="0" max="100"></label><label>Respuesta de dirección<input id="sensitivity" type="range" min="50" max="150"></label><p>Perfil detectado · ' + profileLabel() + ' · ' + deviceProfile.cores + ' núcleos · ' + (deviceProfile.touch ? 'táctil' : 'teclado/ratón') + '</p><p>WASD o flechas · P tienda · Esc pausa · X freno · C crucero · G GPS · H ayudante · Tab cámaras · M mute</p>';
    panel.append(box);
    for (const id of ["quality", "volume", "engineVolume", "ambientVolume", "sensitivity"]) {
      $(id).value = settings[id];
      $(id).oninput = () => {
        settings[id] = id === "quality" ? $(id).value : Number($(id).value);
        apply();
      };
    }
  }
  main();
  if (/^#mapa=\d+$/.test(location.hash)) lobby();
  return main;
}
export function clock(hour) {
  const mins = Math.floor(hour * 60);
  return [Math.floor(mins / 60), mins % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export function download(id) {
  const a = node("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(read(id))], { type: "application/json" }),
  );
  a.download = "FS-27-" + id + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function dealer(v, rig, save, refresh) {
  const panel = $("dealer");
  let tab = "Vehículos",
    paint = "";
  function render(msg = "") {
    panel.replaceChildren();
    const tabs = node("div", "", "tabs");
    for (const key of [
      "Vehículos",
      "Camionetas",
      "Tractores",
      "Autopropulsadas",
      "Usados",
      "Especializados",
      "Implementos",
      "Insumos",
      "Campos",
      "Mis vehículos",
    ]) {
      tabs.append(
        button(
          key,
          () => {
            tab = key;
            render();
          },
          key === tab ? "chosen" : "",
        ),
      );
    }
    const status = node("p", msg);
    status.setAttribute("role", "status");
    panel.append(
      node("h2", "Concesionario"),
      node(
        "p",
        money(v.money) +
          " disponibles · " +
          money(fees(v)) +
          " por día de alquiler",
      ),
      tabs,
      status,
    );
    if (
      [
        "Vehículos",
        "Camionetas",
        "Tractores",
        "Autopropulsadas",
        "Usados",
      ].includes(tab)
    ) {
      panel.append(
        node("small", "Valores de juego estimados · Pintura a elección"),
      );

      const colors = node("div", "", "tabs");
      colors.append(
        button(
          "Original",
          () => {
            paint = "";
            render();
          },
          !paint ? "chosen" : "",
        ),
      );
      paints.forEach((color, i) => {
        const b = button(
          ["Rojo", "Verde", "Azul", "Ocre"][i],
          () => {
            paint = color;
            render();
          },
          color === paint ? "chosen" : "",
        );
        b.style.borderBottom = "5px solid " + color;
        colors.append(b);
      });
      panel.append(colors);
    }
    if (tab === "Campos")
      panel.append(
        node(
          "p",
          "1   Oeste     /     2     /     3     /     4   Este · El minimapa oscurece las parcelas ajenas.",
        ),
      );
    if (tab === "Insumos")
      panel.append(
        node(
          "p",
          v.seeds + " semillas · " + v.fertilizer + " dosis de fertilizante",
        ),
      );
    const own = tab === "Mis vehículos";
    const items = catalog.filter((i) =>
      own
        ? v.assets[i.id]
        : tab === "Usados"
          ? specs[i.id]?.kind === "tractor" && i.cost <= 4400 && !v.assets[i.id]
          : i.group === tab,
    );
    if (!items.length) panel.append(node("p", "Todavía no tenés equipos."));
    for (const item of items) {
      const { id, name, detail, group } = item,
        asset = v.assets[id],
        q = quote(v, item);
      const card = node("div", "", "card");
      const run = (action) => {
        const msg = transact(v, rig, item, action, paint);
        save();
        refresh();
        render(msg);
      };
      card.append(
        node("b", name + (v.current === id ? " · Activo" : "")),
        node("p", detail),
      );
      if(specs[id])inspect(card,specs[id],v.fleet[id]?.paint||paint,asset?(asset.rent?"Alquilado":"Propio"):tab==="Usados"?"Usado":"Nuevo")
      if (tab === "Usados") {
        card.append(
          button(
            "Usado · 48 % desgaste · " + money(q.buy * 0.48),
            () => run("used"),
            "primary",
          ),
        );
      } else if (asset) {
        if (asset.rent)
          card.append(node("p", "Alquiler · " + money(asset.rent) + "/día"));
        card.append(
          button(specs[id] ? "Conducir" : "Acoplar", () => run("use")),
          button(asset.rent ? "Devolver" : "Vender " + money(q.sell), () =>
            run("sell"),
          ),
        );
      } else if (group === "Campos" && v.land[Number(id.slice(3)) - 1])
        card.append(node("small", "En propiedad"));
      else {
        card.append(
          button("Comprar " + money(q.buy), () => run("buy"), "primary"),
        );
        if (specs[id] || ["Implementos", "Especializados"].includes(group))
          card.append(
            button(
              "Alquilar " + money(q.initial) + " + " + money(q.daily) + "/día",
              () => run("rent"),
            ),
          );
      }
      panel.append(card);
    }
  }
  return render;
}
