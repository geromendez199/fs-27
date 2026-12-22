import { fields } from "./fieldsCatalog.js";
const tasks = ["Cosechar", "Arar", "Sembrar", "Fertilizar", "Pulverizar", "Enfardar"];
export function createContracts(v) {
  v.contracts ??= fields.filter((field) => !v.land[Number(field.id.slice(3)) - 1]).slice(0, 8).map((field, i) => ({
    id: `contract-${field.number}`,
    field: field.id,
    task: tasks[(field.number + v.day) % tasks.length],
    reward: Math.round(field.hectares * 240 + i * 90),
    bonus: Math.round(field.hectares * 35),
    due: v.day + 2 + (i % 3),
    active: false,
  }));
  return v.contracts;
}
export function acceptContract(v, id) {
  const contract = createContracts(v).find((item) => item.id === id);
  if (!contract || contract.active) return "Contrato no disponible";
  contract.active = true;
  return `${contract.task} · ${contract.field} aceptado`;
}
export function completeContract(v, id, onTime = true) {
  const contract = createContracts(v).find((item) => item.id === id);
  if (!contract || !contract.active) return "Contrato no activo";
  v.money += contract.reward + (onTime ? contract.bonus : 0);
  contract.active = false;
  contract.done = true;
  return `Contrato terminado · $${contract.reward + (onTime ? contract.bonus : 0)}`;
}
