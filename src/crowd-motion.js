import { Matrix4, Euler, Vector3, MathUtils } from 'three'

const { sin, cos, acos, atan2, hypot, PI } = Math
const tau = 2 * PI
const rot = new Matrix4(),
  euler = new Euler(),
  hip = new Vector3()
const jointMatrices = Array.from({ length: 15 }, () => new Matrix4())
const pivot = new Vector3()

// Each transform maps a point in the bind pose to its new position.
// Parent pose is already included when moving elbows, wrists and ankles.
function bend(index, parent, joints, rx, ry = 0, rz = 0) {
  const center = joints[index]
  rot.makeRotationFromEuler(euler.set(rx, ry, rz, 'YXZ'))
  pivot.copy(center).applyMatrix4(rot).negate().add(center)
  rot.setPosition(pivot)
  jointMatrices[index].multiplyMatrices(jointMatrices[parent], rot)
}

// Solve each leg to a target on the walking surface. The planted foot
// travels backwards in local space at exactly the forward walking speed.
function step(a, side, joints, base) {
  const phase = (a.strides + (side > 0 ? 0.5 : 0)) % 1
  const airborne = phase >= 0.5
  const u = (phase % 0.5) * 2
  const swing = airborne ? sin(PI * u) : 0
  const reach = a.stride * 0.25
  const f = airborne ? -cos(u * PI) - 0.22 * sin(u * tau) : 1 - u * 2
  const thigh = joints[base],
    knee = joints[base + 1],
    ankle = joints[base + 2]
  hip.copy(thigh).applyMatrix4(jointMatrices[0])
  const dz = ankle.z + reach * f - hip.z
  // Roll from heel strike to toe-off. Raise the ankle as the shoe
  // pivots around the toe, so the sole stays above the paving.
  const toe = airborne ? 0.258 * (1 - u) : 0.258 * MathUtils.smoothstep(u, 0.66, 1)
  const heel = airborne ? 0.112 * u : 0.112 * (1 - MathUtils.smoothstep(u, 0, 0.22))
  const dy = hip.y - ankle.y - 0.077 * swing - 0.163 * toe - 0.059 * heel
  const l1 = thigh.distanceTo(knee),
    l2 = knee.distanceTo(ankle)
  const L = Math.min(l1 + l2 - 0.0002, hypot(dy, dz))
  const alpha = atan2(dz, dy) + acos(MathUtils.clamp((L * L + l1 * l1 - l2 * l2) / (2 * L * l1), -1, 1))
  const beta = atan2(dz, dy) - acos(MathUtils.clamp((L * L + l2 * l2 - l1 * l1) / (2 * L * l2), -1, 1))
  const first = atan2(knee.z - thigh.z, thigh.y - knee.y) - alpha
  const second = atan2(ankle.z - knee.z, knee.y - ankle.y) - beta
  bend(base, 0, joints, first, 0, -side * 0.027)
  bend(base + 1, base, joints, second - first)
  bend(base + 2, base + 1, joints, -second + toe - heel + 0.19 * swing * (1 - u) - 0.077 * swing * u)
}

export function pose(a, time) {
  const { joints, phase, action } = a
  const t = time * a.tempo + phase
  const walking = action === 'walk'
  const stride = walking ? cos(a.strides * tau) : 0
  const beat = sin(1.52 * t)
  const talking = action === 'talk'
  const cooking = action === 'cook'
  const eating = action === 'dine'
  const playing = action === 'play'
  const browse = action === 'browse'
  const lift = eating ? Math.max(0, sin(0.94 * t)) ** 3 : 0
  const phone = action === 'phone' || action === 'photo'
  const raise = action === 'photo' ? 0.5 + 0.5 * Math.tanh(3 * sin(t * 0.764)) : 0
  const leg = joints[3].y - joints[5].y
  const reach = a.stride * 0.25
  const drop = leg - Math.sqrt(leg * leg - reach * reach)
  const tilt = walking ? -0.007 - drop * stride * stride : 0
  const weight = walking ? 0.019 * sin(a.strides * tau) : 0.018 * sin(t * 0.63)
  jointMatrices[0].makeTranslation(weight, tilt, 0)
  const lean = playing
    ? 0.172 + 0.037 * sin(t * 2.7)
    : eating
      ? 0.179 + 0.106 * lift
      : cooking
        ? 0.083 + 0.089 * sin(2.05 * t)
        : browse
          ? 0.065
          : 0.021
  const nod = eating
    ? 0.168 + 0.068 * beat
    : cooking
      ? 0.14 + 0.149 * beat
      : browse
        ? 0.18 + 0.195 * beat
        : phone
          ? 0.421 - 0.444 * raise
          : talking
            ? 0.08 + 0.066 * sin(t * 3.7)
            : -0.07 + 0.054 * beat
  let glance = sin(0.68 * t) * 0.295 + 0.113 * sin(1.61 * t)
  if (walking) glance += a.lookAt ?? 0
  if (a.aboard) glance -= a.look * (0.66 + 0.35 * beat)
  if (browse || talking) glance *= 1.34
  if (eating) glance *= 1.38 - lift
  if (playing) glance *= 0.23
  bend(
    1,
    0,
    joints,
    lean + beat * 0.012,
    0.067 * stride + (cooking ? 0.34 : browse ? 0.245 : 0.061) * sin(t),
    weight * 0.62
  )
  bend(
    2,
    1,
    joints,
    nod,
    phone ? 0.044 * glance : MathUtils.clamp(glance, -1.22, 1.22),
    0.033 * sin(t * 0.91)
  )
  for (const side of [-1, 1]) {
    const j = side === -1 ? 3 : 9
    if (walking) step(a, side, joints, j)
    else if (a.seat) {
      // Rest hips on the seat. The low cruiser benches need the knees
      // higher and the feet farther forward than the counter stools.
      const low = a.aboard || a.gondola !== undefined
      const thigh = (low ? -1.795 : -1.393) + 0.041 * side * sin(0.63 * t)
      const shin = (low ? -0.23 : 0.248) + 0.074 * side
      bend(j, 0, joints, thigh, side * 0.052)
      bend(j + 1, j, joints, shin - thigh)
      bend(j + 2, j + 1, joints, -shin + 0.061)
    } else {
      jointMatrices[j].copy(jointMatrices[0])
      jointMatrices[j + 1].copy(jointMatrices[0])
      jointMatrices[j + 2].copy(jointMatrices[0])
    }
    let swing = walking ? -side * stride * 0.253 : 0.029 * beat
    let flex = -0.097 + (walking ? -0.091 * (1 + side * stride) : 0)
    let yaw = 0,
      roll = 0
    if (phone && side === -1) {
      swing = -0.361 - 0.58 * raise
      flex = -1.48 - 0.12 * raise
      yaw = 0.49
      roll = -0.065
    } else if (cooking && a.name === 'ladle' && side === -1) {
      swing = -0.213 + 0.128 * sin(t * 1.41)
      flex = 0.74 + 0.31 * sin(t * 2.15)
      yaw = 0.21 * beat
    } else if (playing) {
      // The hand at the stick steers while the other taps buttons.
      swing = -0.45 + 0.042 * cos(3.19 * t)
      flex = -1.103 + (side === 1 ? 0.096 * sin(12.31 * t) : 0.045 * beat)
      yaw = -side * 0.22 + (side === -1 ? 0.127 * sin(t * 4.14) : 0)
    } else if (a.seat && ['student', 'shoulderbag'].includes(a.name)) {
      // These figures hold a hem or bag, keep each hand near the hip.
      swing = -0.276
      flex = -0.463
    } else if (a.seat) {
      const reach = side === -1 ? lift : 0
      swing = eating ? -0.543 - 0.242 * reach : -0.196
      flex = eating ? -1.284 - 0.79 * reach : -1.034
      yaw = -side * (0.199 + 0.24 * reach)
    } else if (cooking && a.name === 'sushi') {
      swing = -0.305 - 0.096 * beat
      flex = side < 0 ? -0.702 - 0.255 * sin(t * 5.63) : -0.97
      yaw = -side * 0.21
    } else if (talking && side === 1) {
      const gesture = 0.5 + 0.5 * sin(t * 1.63)
      swing = -0.12 - 0.19 * gesture
      flex -= gesture * 0.76
      yaw = -0.28
    }
    if (a.name === 'commuter' && side === -1) {
      swing = 0
      flex = 0
    }
    bend(j + 3, 1, joints, swing, yaw, roll)
    bend(j + 4, j + 3, joints, flex)
    bend(j + 5, j + 4, joints, phone && side === -1 ? -0.32 : 0.03)
  }
  return jointMatrices
}
