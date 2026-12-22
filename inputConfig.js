// Parámetros centrales de entrada. Ajustables sin tocar la simulación.
export const inputConfig = {
  steeringSensitivity: 1,
  returnSpeed: 12,
  steeringSpeed: 7,
  gamepadDeadzone: 0.12,
  gamepadExponent: 1.5,
  cameraInvertY: false,
  cameraSensitivity: 1,
};

export function radialDeadzone(value, deadzone = inputConfig.gamepadDeadzone) {
  const magnitude = Math.abs(value);
  if (magnitude <= deadzone) return 0;
  const normalized = (magnitude - deadzone) / (1 - deadzone);
  return Math.sign(value) * Math.pow(Math.min(1, normalized), inputConfig.gamepadExponent);
}
