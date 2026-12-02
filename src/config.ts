export const hero = {
  name: 'Kael',
  title: 'Patrulheiro da Aurora',
  health: 100,
  radius: 0.46,
  walkSpeed: 3,
  runSpeed: 6,
  turnSpeed: 12,
  animationFade: 0.18,
}

export type Point = { x: number; z: number }
export type Placement = Point & { radius: number; yaw: number }
export const arena = {
  halfWidth: 23,
  halfLength: 16,
  baseX: 17,
  baseRadius: 4,
  spawn: { x: -13, z: 0 },
  neutralCamps: [{ x: -6, z: -9 }, { x: 6, z: 9 }, { x: 6, z: -9 }, { x: -6, z: 9 }],
  trees: [-1, 1].flatMap((sideX) => [-1, 1].flatMap((sideZ) => [
    { x: 5, z: 14, size: 0.92 }, { x: 10, z: 13, size: 1.13 },
    { x: 17, z: 12.3, size: 1.06 }, { x: 21, z: 7.7, size: 0.83 },
  ].map(({ x, z, size }) => ({ x: x * sideX, z: z * sideZ, size, yaw: x * sideZ, radius: 0.65 * size })))),
  rocks: [
    { x: -8, z: -4, radius: 1.1, yaw: 0.6 },
    { x: 8, z: 4, radius: 1.1, yaw: Math.PI + 0.6 },
    { x: 8, z: -4, radius: 1.1, yaw: -0.6 },
    { x: -8, z: 4, radius: 1.1, yaw: Math.PI - 0.6 },
    { x: 0, z: -5.4, radius: 1.05, yaw: 0.5 },
    { x: 0, z: 5.4, radius: 1.05, yaw: Math.PI + 0.5 },
  ] satisfies Placement[],
}

export const obstacles = [
  ...arena.rocks,
  ...arena.trees,
  { x: -arena.baseX, z: 0, radius: 1.05 },
  { x: arena.baseX, z: 0, radius: 1.05 },
]

export const cameraView = { distance: 15, height: 18, follow: 5, lookAhead: 1.1, fov: 43 }
export const graphics = {
  low: { pixelRatio: 1, shadows: false },
  high: { pixelRatio: 1.5, shadows: true },
}
export type Quality = keyof typeof graphics
