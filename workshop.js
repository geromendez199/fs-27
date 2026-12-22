import { specs, operation } from "./vehicleCatalog.js";
import { mix } from "./harvest.js";
import { paints } from "./gameState.js";
export function workshop(v, p, save) {
  const node = document.getElementById("workshop"),
    feedback = document.getElementById("feedback");
  function draw() {
    node.replaceChildren();
    if (!v.current) return;
    const model = specs[v.current],
      m = v.fleet[v.current];
    const h = document.createElement("h3");
    h.textContent = model.brand + " " + model.model;
    node.append(h);
    const info = document.createElement("p");
    info.textContent =
      "Motor " +
      Math.round(v.heat) +
      " °C · Hidráulica " +
      Math.round(v.hydraulic) +
      " % · Batería " +
      Math.round(v.battery) +
      " % · " +
      (v.hours * 60).toFixed(1) +
      " min";
    node.append(info);
    function option(label, cost, change) {
      const b = document.createElement("button");
      b.textContent = label + (cost ? " · $" + cost : "");
      b.onclick = () => {
        if (v.money < cost) return (feedback.textContent = "Falta saldo");
        v.money -= cost;
        feedback.textContent = change() || "Configuración aplicada";
        save();
        draw();
      };
      node.append(b);
    }
    option("Pintar", 60, () => {
      m.paint = paints[(paints.indexOf(m.paint) + 1) % paints.length];
    });
    if (model.kind === "tractor") {
      if (model.traction !== "Orugas")
        option(v.dual ? "Rodado simple" : "Duales", v.dual ? 0 : 150, () => {
          v.dual = !v.dual;
        });
      option(
        v.weight ? "Quitar lastre" : "Contrapeso",
        v.weight ? 0 : 80,
        () => {
          v.weight = !v.weight;
        },
      );
    }
    if (v.attached && operation(v) === 3) {
      const solutions =
        model.kind === "spread" || v.tool === 19
          ? ["fed", "lime"]
          : ["fed", "herb"];
      option(
        "Aplicar · " +
          ({ herb: "Herbicida", lime: "Cal", fed: "Fertilizante" }[
            v.treatment
          ] || "Fertilizante"),
        0,
        () => {
          v.treatment = v.treatment === solutions[1] ? "fed" : solutions[1];
        },
      );
    }
    if (v.attached && operation(v) === 8)
      option("Mezclar TMR", 0, () => mix(v, p));
    const totals = document.createElement("p");
    totals.textContent =
      "Silaje " +
      Math.floor(v.goods.silage || 0) +
      " kg · Ración " +
      (v.goods.feed || 0) +
      " kg · Fardos " +
      v.bales.length +
      " · Silobolsas " +
      v.bags.length;
    node.append(totals);
  }
  return draw;
}
