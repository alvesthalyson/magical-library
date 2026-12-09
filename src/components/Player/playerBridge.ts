// Ponte entre o Player e quem precisa mexer nele de fora (os portais).
// O Player registra aqui a função de teletransporte quando monta.
export const playerBridge = {
  /** Leva o visitante (pés em x, y, z) e o faz olhar na direção `yaw` (radianos). */
  teleport: null as null | ((x: number, y: number, z: number, yaw: number) => void),
};
