// Both manual GPS and the field helper feed the same steering controller.
export function guide(v, p, heading) {
  const g = v.gps;
  const lateral = (p.x - g.x) * Math.cos(g.a) - (p.z - g.z) * Math.sin(g.a);
  const command = 1.8 * (g.a - heading) + 0.35 * lateral;
  const full = !v.tool && v.load >= v.capacity;
  const finished =
    g.row &&
    ((Math.cos(g.a) > 0 && p.z <= -23) || (Math.cos(g.a) < 0 && p.z >= 23));
  if (Math.abs(p.x) > 60 || Math.abs(p.z) > 60 || full || finished) {
    v.gps = null;
    v.cruise = 0;
    v.park = true;
    return 0;
  }
  return Math.max(-1, Math.min(1, command));
}
export function startRow(v, rig) {
  const p = rig.position;
  if (!v.owned || !v.attached)
    return "Necesitás el campo y un implemento acoplado";
  if (
    Math.abs(p.x) > 16 ||
    Math.abs(p.z) > 28 ||
    Math.abs(Math.cos(rig.rotation.y)) < 0.8
  )
    return "Ubicate en el campo apuntando al norte o al sur";
  const a = Math.round(rig.rotation.y / Math.PI) * Math.PI;
  v.gps = {
    x: Math.max(-14, Math.min(14, 4 * Math.round((p.x - 2) / 4) + 2)),
    z: p.z,
    a,
    row: true,
  };
  v.power = v.active = true;
  v.park = false;
  v.cruise = 3.8;
  return "Ayudante · Pasada automática hasta la cabecera";
}
