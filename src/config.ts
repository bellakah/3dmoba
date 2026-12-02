export const hero = {
  name: 'Kael',
  title: 'Explorador',
  radius: 0.46,
  walkSpeed: 3,
  runSpeed: 6,
  turnSpeed: 12,
  animationFade: 0.18,
}

export type Point = { x: number; z: number }
export type Placement = Point & { radius: number; yaw: number }
export const mining = {
  x: 0,
  z: -2.4,
  radius: 1.05,
  yaw: 0.5,
  selectRange: 5.8,
  workRange: 2.15,
  seconds: 3,
  xp: 10,
  xpPerLevel: 50,
}

export const village = {
  halfWidth: 23,
  halfLength: 16,
  spawn: { x: -4, z: 1 },
  well: { x: -7, z: 0, radius: 1.25 },
  houses: [
    { x: -10, z: -5.8, radius: 2.8, yaw: 0.23, roof: 0xb05d52 },
    { x: -14, z: 2.3, radius: 2.8, yaw: 0.64, roof: 0x587d78 },
    { x: -4.8, z: -7.8, radius: 2.8, yaw: -0.25, roof: 0xbd7756 },
  ],
  trees: [-1, 1].flatMap((sideX) => [-1, 1].flatMap((sideZ) => [
    { x: 5, z: 14, size: 0.92 }, { x: 10, z: 13, size: 1.13 },
    { x: 17, z: 12.3, size: 1.06 }, { x: 21, z: 7.7, size: 0.83 },
  ].map(({ x, z, size }) => ({ x: x * sideX, z: z * sideZ, size, yaw: x * sideZ, radius: 0.65 * size })))),
  rocks: [
    { x: -19, z: -5, radius: 1.1, yaw: 0.6 },
    { x: 8, z: 4, radius: 1.1, yaw: Math.PI + 0.6 },
    { x: 8, z: -4, radius: 1.1, yaw: -0.6 },
    { x: -8, z: 4, radius: 1.1, yaw: Math.PI - 0.6 },
    { x: 3.5, z: -6.8, radius: 1.05, yaw: 0.5 },
    { x: 1, z: 7.4, radius: 1.05, yaw: Math.PI + 0.5 },
  ] satisfies Placement[],
}

export const obstacles = [
  ...village.rocks,
  ...village.trees,
  ...village.houses,
  village.well,
  mining,
]

export const cameraView = { distance: 15, height: 18, follow: 5, lookAhead: 1.1, fov: 43 }
export const graphics = {
  low: { pixelRatio: 1, shadows: false },
  high: { pixelRatio: 1.5, shadows: true },
}
export type Quality = keyof typeof graphics
