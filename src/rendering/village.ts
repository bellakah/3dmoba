import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh,
  Mesh, MeshStandardMaterial, Object3D, OctahedronGeometry, PlaneGeometry, RingGeometry, Shape, Vector3,
} from 'three'
import { mining, village } from '../config.ts'
import { normalizeModel, type Assets } from './assets.ts'

export function createVillage({ tree, fern, rock }: Assets) {
  const root = new Group()
  const materials = new Map<number, MeshStandardMaterial>()
  function material(color: number) {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.88 }))
    return materials.get(color)!
  }

  function place(geometry: Mesh['geometry'], color: number, x: number, y: number, z: number, parent = root) {
    const mesh = new Mesh(geometry, material(color))
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function floor(geometry: Mesh['geometry'], color: number, x: number, y: number, z: number) {
    const mesh = place(geometry, color, x, y, z)
    mesh.rotation.x = -Math.PI / 2
    return mesh
  }

  floor(new PlaneGeometry(190, 190), 0x77905a, 0, -0.065, 0)
  floor(new PlaneGeometry(56, 40), 0x87a35e, 0, 0, 0)
  floor(new CircleGeometry(5.65, 26), 0xb3a176, -8.7, 0.008, 0)
  floor(new CircleGeometry(4.2, 20), 0x9e8c68, mining.x, 0.009, mining.z)
  const trail = floor(new CircleGeometry(1, 24), 0xbcaa7e, -1.5, 0.012, 0.4)
  trail.scale.set(11.2, 1.95, 1)
  trail.rotateZ(-0.13)

  const stones = new InstancedMesh(new BoxGeometry(0.34, 0.035, 0.29), material(0xffffff), 80)
  const tile = new Object3D()
  const color = new Color()
  for (let index = 0; index < stones.count; index++) {
    const x = -13 + (index % 40) * 0.48
    const z = (index < 40 ? 0.8 : -0.15) + 0.47 * Math.sin(index * 3.14 / 5) + (x + 2) * 0.06
    tile.position.set(x, 0.016, z)
    tile.rotation.y = index * 1.17
    tile.scale.setScalar(0.55 + (index % 6) * 0.095)
    tile.updateMatrix()
    stones.setMatrixAt(index, tile.matrix)
    stones.setColorAt(index, color.setHSL(0.11, 0.15, 0.57 + (index % 5) * 0.035))
  }
  stones.receiveShadow = true
  root.add(stones)

  const roofSection = new Shape()
  roofSection.moveTo(-2.16, 0)
  roofSection.lineTo(0, 1.44)
  roofSection.lineTo(2.16, 0)
  roofSection.closePath()
  const roof = new ExtrudeGeometry(roofSection, { depth: 3.75, bevelEnabled: false })
  const walls = new BoxGeometry(3.8, 2.3, 3.3)
  const foundation = new BoxGeometry(3.96, 0.42, 3.46)
  const beam = new BoxGeometry(0.14, 2.24, 0.14)
  const door = new BoxGeometry(0.8, 1.43, 0.14)
  const shutter = new BoxGeometry(0.61, 0.65, 0.16)
  const glass = new BoxGeometry(0.39, 0.41, 0.02)
  const chimney = new BoxGeometry(0.55, 1.44, 0.55)
  for (const house of village.houses) {
    const cottage = new Group()
    cottage.position.set(house.x, 0, house.z)
    cottage.rotation.y = house.yaw
    root.add(cottage)
    place(foundation, 0x767367, 0, 0.21, 0, cottage)
    place(walls, 0xf2d8a7, 0, 1.28, 0, cottage).castShadow = true
    place(roof, house.roof, 0, 2.43, -1.875, cottage).castShadow = true
    place(chimney, 0xa77864, 1.12, 3.1, -0.75, cottage).castShadow = true
    for (const side of [-1, 1]) {
      place(beam, 0x594338, side * 1.82, 1.33, 1.65, cottage)
      place(shutter, 0x594338, side * 1.12, 1.53, 1.67, cottage)
      place(glass, 0xffd683, side * 1.12, 1.53, 1.76, cottage)
    }
    place(door, 0x644739, 0, 0.92, 1.7, cottage)
  }

  const { x: wellX, z: wellZ } = village.well
  place(new CylinderGeometry(1.18, 1.24, 0.62, 12), 0x767d7b, wellX, 0.31, wellZ).castShadow = true
  place(new CylinderGeometry(1.26, 1.26, 0.13, 12), 0xaaa79a, wellX, 0.64, wellZ)
  place(new CylinderGeometry(0.95, 0.95, 0.02, 12), 0x466a71, wellX, 0.713, wellZ)
  const pole = new BoxGeometry(0.16, 2.05, 0.16)
  place(pole, 0x73553b, wellX - 1, 1.03, wellZ)
  place(pole, 0x73553b, wellX + 1, 1.03, wellZ)
  place(new BoxGeometry(2.3, 0.16, 0.19), 0x73553b, wellX, 2.03, wellZ)

  const treeModel = normalizeModel(tree.scene, 4.9, 'y')
  const fernModel = normalizeModel(fern.scene, 1.95, 'width')
  const rockModel = normalizeModel(rock.scene, 2.12, 'width')
  function plant(model: Object3D, x: number, z: number, scale: number, yaw: number, shadow: boolean) {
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

  for (const pos of village.rocks) plant(rockModel, pos.x, pos.z, pos.radius / 1.05, pos.yaw, true)
  for (const pos of village.trees) {
    plant(treeModel, pos.x, pos.z, pos.size, pos.yaw, true)
    plant(fernModel, pos.x - Math.sign(pos.x) * 1.4, pos.z - Math.sign(pos.z) * 1.3, pos.size, pos.yaw, false)
  }
  for (const [x, z] of [[3, 3], [-2, 4.5], [2.7, -4.8], [13, 6], [12, -7], [-5.4, 4.5], [-16, -3], [-1.1, -5.8]]) {
    plant(fernModel, x, z, 0.8, x, false)
  }

  plant(rockModel, mining.x, mining.z, 1, mining.yaw, true)
  floor(new RingGeometry(1.29, 1.37, 36), 0xffd294, mining.x, 0.033, mining.z)
  const ore = new OctahedronGeometry(0.22)
  for (const [x, y, z] of [[-0.44, 0.49, 0.38], [-0.08, 0.63, 0.52], [0.32, 0.47, 0.54], [0.5, 0.36, -0.45]]) {
    const crystal = place(ore, 0xe19563, mining.x + x, y, mining.z + z)
    crystal.scale.set(1.18, 0.68, 0.91)
    crystal.rotation.set(0.45 + z, x * 4, 0.38)
  }

  return {
    root,
    marker: new Vector3(mining.x, 2.25, mining.z),
    shadowTarget: new Vector3(-4, 0, 0),
    dispose: () => stones.dispose(),
  }
}
