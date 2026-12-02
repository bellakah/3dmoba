export const hero = {
  name: 'Kael',
  title: 'Explorador',
  radius: 0.46,
  walkSpeed: 3,
  runSpeed: 6,
  turnSpeed: 12,
  animationFade: 0.18,
}

export const cameraView = { distance: 15, height: 18, follow: 5, lookAhead: 1.1, fov: 43 }
export const graphics = {
  low: { pixelRatio: 1, shadows: false },
  high: { pixelRatio: 1.5, shadows: true },
}
export type Quality = keyof typeof graphics
