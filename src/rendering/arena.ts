import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh,
  MeshStandardMaterial, Object3D, OctahedronGeometry, PlaneGeometry, RingGeometry, Vector3,
} from 'three'
import { arena } from '../config.ts'
import { normalizeModel, type Assets } from './assets.ts'

const stone = 0x727d76
const trim = 0x313f3d
const gold = 0xdeac60

export function createArena({ tree, fern, rock }: Assets) {
  const root = new Group()
  const materials = new Map<number, MeshStandardMaterial>()
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.9 }))
    return materials.get(color)!
  }
  const place = (geometry: Mesh['geometry'], color: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material(color))
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  const floor = (width: number, length: number, color: number, x: number, y: number, z: number) => {
    const mesh = place(new PlaneGeometry(width, length), color, x, y, z)
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }
  const disc = (radius: number, color: number, x: number, y: number, z: number, sides = 48) => {
    const mesh = place(new CircleGeometry(radius, sides), color, x, y, z)
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }
  const ring = (radius: number, thickness: number, color: number, x: number, y: number, z: number) => {
    const mesh = place(new RingGeometry(radius - thickness, radius, 48), color, x, y, z)
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }

  floor(200, 200, 0x1c4950, 0, -2.8, 0)
  place(new BoxGeometry(47.6, 2.5, 33.6), 0x263c40, 0, -1.42, 0)
  place(new BoxGeometry(47, 0.36, 33), 0x8e9577, 0, -0.24, 0)
  floor(46, 32, 0x506a4e, 0, 0, 0)
  floor(46, 4.8, 0x465852, 0, 0.005, 0)
  floor(5.4, 32, 0x465852, 0, 0.006, 0)

  const paving = new InstancedMesh(new BoxGeometry(0.95, 0.025, 0.95), material(0xffffff), 360)
  const tile = new Object3D()
  const color = new Color()
  let index = 0
  for (let z = -15.5; z < 16; z++) {
    for (let x = -22.5; x < 23; x++) {
      if (Math.abs(z) > 2 && Math.abs(x) > 2) continue
      if (Math.hypot(x, z) < 3.9 || Math.hypot(Math.abs(x) - arena.baseX, z) < 4.1) continue
      tile.position.set(x, 0.011, z)
      tile.updateMatrix()
      paving.setMatrixAt(index, tile.matrix)
      paving.setColorAt(index++, color.setHSL(0.16 + 0.018 * Math.sin(x * 2), 0.12, 0.41 + 0.055 * Math.cos(x * 7 + z * 4)))
    }
  }
  paving.count = index
  paving.receiveShadow = true
  root.add(paving)

  const edgeBlock = new BoxGeometry(1.92, 0.45, 0.47)
  const edgeCaps = new InstancedMesh(edgeBlock, material(0x697870), 76)
  index = 0
  for (const side of [-1, 1]) {
    for (let x = -22; x <= 22; x += 2) {
      tile.position.set(x, 0.14, side * 16.13)
      tile.rotation.y = 0
      tile.updateMatrix()
      edgeCaps.setMatrixAt(index++, tile.matrix)
    }
    for (let z = -14; z <= 14; z += 2) {
      tile.position.set(side * 23.12, 0.14, z)
      tile.rotation.y = Math.PI / 2
      tile.updateMatrix()
      edgeCaps.setMatrixAt(index++, tile.matrix)
    }
  }
  edgeCaps.receiveShadow = true
  root.add(edgeCaps)

  disc(3.75, trim, 0, 0.031, 0)
  disc(3.54, stone, 0, 0.035, 0)
  ring(3.41, 0.1, gold, 0, 0.041, 0)
  ring(2.28, 0.055, trim, 0, 0.044, 0)
  const sigil = place(new PlaneGeometry(1.65, 1.65), 0x405856, 0, 0.05, 0)
  sigil.rotation.x = -Math.PI / 2
  sigil.rotateZ(Math.PI / 4)

  const plinth = new CylinderGeometry(0.77, 1.03, 0.45, 8)
  const crystalShape = new OctahedronGeometry(0.83)
  const crystals: Mesh[] = []
  for (const side of [-1, 1]) {
    const x = side * arena.baseX
    const accent = side < 0 ? 0x92e7e7 : 0xff9e76
    disc(arena.baseRadius, trim, x, 0.031, 0)
    disc(arena.baseRadius - 0.16, stone, x, 0.035, 0)
    ring(arena.baseRadius - 0.35, 0.13, accent, x, 0.041, 0)
    ring(arena.baseRadius - 1.05, 0.05, trim, x, 0.043, 0)
    place(plinth, trim, x, 0.225, 0).castShadow = true
    const crystal = new Mesh(crystalShape, new MeshStandardMaterial({
      color: accent, emissive: accent, emissiveIntensity: 0.28, flatShading: true,
    }))
    crystal.position.set(x, 1.55, 0)
    crystal.scale.y = 1.6
    crystal.castShadow = true
    root.add(crystal)
    crystals.push(crystal)
  }

  for (const camp of arena.neutralCamps) {
    disc(2.15, 0x666d50, camp.x, 0.012, camp.z, 12)
    ring(1.88, 0.08, 0x828566, camp.x, 0.014, camp.z)
    ring(1.33, 0.055, 0x515e49, camp.x, 0.016, camp.z)
  }

  const treeModel = normalizeModel(tree.scene, 4.9, 'y')
  const fernModel = normalizeModel(fern.scene, 1.95, 'width')
  const rockModel = normalizeModel(rock.scene, 2.12, 'width')
  const plant = (model: Object3D, x: number, z: number, scale: number, yaw: number, shadow: boolean) => {
    const instance = model.clone()
    instance.position.set(x, 0, z)
    instance.scale.setScalar(scale)
    instance.rotation.y = yaw
    instance.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = shadow
        object.receiveShadow = true
      }
    })
    root.add(instance)
  }
  for (const pos of arena.rocks) plant(rockModel, pos.x, pos.z, pos.radius / 1.05, pos.yaw, true)
  for (const pos of arena.trees) {
    plant(treeModel, pos.x, pos.z, pos.size, pos.yaw, true)
    plant(fernModel, pos.x - Math.sign(pos.x) * 1.4, pos.z - Math.sign(pos.z) * 1.3, pos.size, pos.yaw, false)
  }
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      for (const [x, z] of [[3.3, 6.8], [9.7, 7.8], [11.1, 10.6], [14.2, 6.4], [19, 9]]) {
        plant(fernModel, x * xSide, z * zSide, 0.77, x, false)
      }
    }
  }

  return {
    root,
    update(time: number) {
      crystals[0].rotation.y = time * 0.37
      crystals[1].rotation.y = -time * 0.37
      const bob = Math.sin(time * 1.5) * 0.11
      crystals[0].position.y = 1.55 + bob
      crystals[1].position.y = 1.55 + bob
    },
    shadowTarget: new Vector3(-6, 0, 0),
    dispose() {
      edgeCaps.dispose()
      paving.dispose()
    },
  }
}
