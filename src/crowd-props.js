import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Each item is one batch, with its grip at the local origin.
function paint(geometry, color) {
  const rgb = new T.Color(color)
  const count = geometry.attributes.position.count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3)
  return geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
}
function box(w, h, d, x, y, z, color) {
  return paint(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
}
function handset() {
  return mergeGeometries([
    box(0.082, 0.161, 0.012, 0, 0, 0, 0x242630),
    box(0.073, 0.146, 0.001, 0, 0, -0.0062, 0x79acdf),
    box(0.066, 0.047, 0.001, 0, 0.039, -0.007, 0xfba46a),
    box(0.06, 0.019, 0.001, -0.002, -0.015, -0.007, 0xe4edff),
    box(0.044, 0.018, 0.001, 0.009, -0.045, -0.007, 0x307ada),
    box(0.027, 0.045, 0.003, 0.019, 0.049, 0.007, 0x515866),
    ...[0.039, 0.058].map((y) =>
      paint(
        new T.CylinderGeometry(0.007, 0.007, 0.003, 8).rotateX(Math.PI / 2).translate(0.019, y, 0.009),
        0x141621
      )
    ),
  ])
}
function bag() {
  const parts = [
    box(0.124, 0.277, 0.31, 0, -0.271, 0, 0xe4b687),
    box(0.114, 0.004, 0.3, 0, -0.132, 0, 0x5b3c20),
    box(0.127, 0.048, 0.312, 0, -0.375, 0, 0x97362d),
  ]
  for (const s of [-1, 1]) {
    parts.push(box(0.003, 0.082, 0.086, s * 0.063, -0.241, 0, 0xae3320))
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.054, -0.14, -0.075),
      new T.Vector3(s * 0.021, 0, 0),
      new T.Vector3(s * 0.054, -0.14, 0.075),
    ])
    parts.push(paint(new T.TubeGeometry(curve, 12, 0.005, 5), 0x542e20))
  }
  return mergeGeometries(parts)
}
function sticks() {
  return mergeGeometries(
    [-1, 1].map((s) =>
      paint(
        new T.CylinderGeometry(0.002, 0.004, 0.253, 6)
          .translate(0, 0.074, 0)
          .rotateZ(s * 0.052)
          .translate(s * 0.011, 0, 0),
        0xf6cd96
      )
    )
  )
}

export function handProps(app, actors) {
  const batches = []
  function batch(name, geometry) {
    const mesh = new T.InstancedMesh(geometry, app.material('model'), actors.length)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    app.scene.add(mesh)
    batches.push(mesh)
    return mesh
  }
  const phones = batch('Camera phones', handset())
  const shopping = batch('Paper bags', bag())
  const chopsticks = batch('Chopsticks', sticks())
  const item = new T.Matrix4(),
    matrix = new T.Matrix4()
  const grip = new T.Vector3(),
    target = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const q = new T.Quaternion()
  function place(mesh, world) {
    mesh.setMatrixAt(mesh.count++, matrix.multiplyMatrices(world, item))
  }
  return {
    begin() {
      for (const mesh of batches) mesh.count = 0
    },
    attach(a, bones, world) {
      const x = a.name === 'grandpa' ? -0.306 : a.name === 'worker' ? -0.224 : -0.261
      if (a.action === 'photo' || a.action === 'phone') {
        matrix.makeRotationX(2.72).setPosition(x + 0.011, 0.746, 0.029)
        item.multiplyMatrices(bones[8], matrix)
        place(phones, world)
      } else if (a.action === 'walk' && a.id % 3 !== 1 && ['worker', 'jacket'].includes(a.name)) {
        grip.set(x, 0.789, 0.044).applyMatrix4(bones[8])
        grip.x -= 0.039
        item.makeRotationX(-0.116 * Math.cos(a.strides * 2 * Math.PI)).setPosition(grip)
        place(shopping, world)
      } else if (a.action === 'dine' && ['grandpa', 'jacket', 'worker'].includes(a.name)) {
        grip.set(x, 0.796, 0.044).applyMatrix4(bones[8])
        target.set(0, 1.549, 0.116).applyMatrix4(bones[2])
        const lift = T.MathUtils.smoothstep(grip.y, 1.19, 1.384)
        target
          .lerp(up.set(-0.035, 1.063, 0.592), 1 - lift)
          .sub(grip)
          .normalize()
        q.setFromUnitVectors(up.set(0, 1, 0), target)
        item.makeRotationFromQuaternion(q).setPosition(grip)
        place(chopsticks, world)
      }
    },
    end() {
      for (const mesh of batches) {
        mesh.visible = mesh.count > 0
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
