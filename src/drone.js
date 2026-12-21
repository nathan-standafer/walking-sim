// Control points in metres along the canal, spaced two seconds apart.
// X, height, Z, gimbal heading and tilt in degrees. The heading winds
// through a full turn, so the camera always takes the long bend at each end.
const course = [
  // Drift past the displays, then crane up to reveal the circular plaza.
  [-4.3, 14, 61, 22, -6],
  [-4.6, 11.5, 51, 29, 4],
  [-3.1, 11, 39, 35, 3],
  [-0.5, 12, 28, 19, -14],
  [1.4, 18, 16, -1, -31],
  [2.8, 21, 4, -9, -45],
  [3.6, 19, -8, -18, -28],
  // Rise alongside Ebisu Tower from across the channel.
  [4, 17, -20, -24, 4],
  [4.5, 18, -32, -32, 17],
  [4.6, 22.5, -44, -57, 22],
  [4, 26, -55, -80, 15],
  [3, 23, -66, -32, -22],
  [1.7, 20, -78, -12, -33],
  [1.9, 17, -91, -30, -37],
  [0, 14, -100, -81, -23],
  [-3, 11, -99, -136, -6],
  // Come back low over the wake, staying above the boat at any launch time.
  [-3.8, 8, -91, -163, 18],
  [-1.2, 6.6, -80, -168, 21],
  [1, 5, -68, -152, 21],
  [3, 4, -56, -139, 14],
  [3.6, 4, -43, -160, 3],
  [2.7, 4, -30, -179, 1],
  [1.8, 6, -19, -191, -4],
  // Clear the crowd, track the runner and turn over the southern quay.
  [-0.9, 10.5, -8, -197, -8],
  [-3.5, 10.9, 3, -210, -6],
  [-4.8, 10.5, 14, -217, 10],
  [-4.3, 9, 26, -238, 17],
  [-3.2, 7.5, 37, -253, 19],
  [-2.2, 6, 47, -224, 8],
  [-2, 8.2, 59, -200, -8],
  [-1.2, 12.6, 69, -222, -27],
  [2, 16, 74, -265, -50],
  [3, 19, 72, -317, -39],
  [-0.6, 17, 68, -338, -20],
]
const interval = 2
const radians = Math.PI / 180
export const flightDuration = course.length * interval

// A periodic cubic B-spline keeps velocity and acceleration continuous
// through the turns, including when the recording loops back to frame zero.
export function flightPose(seconds) {
  const sample = seconds / interval
  const i = Math.floor(sample)
  const v = sample - i,
    u = 1 - v
  const weights = [u ** 3, 4 - 6 * v * v + 3 * v ** 3, 4 - 6 * u * u + 3 * u ** 3, v ** 3]
  const values = [0, 0, 0, 0, 0]
  const slope = [-3 * u * u, -12 * v + 9 * v * v, 12 * u - 9 * u * u, 3 * v * v]
  let panRate = 0
  for (let k = 0; k < 4; k++) {
    const j = i + k - 1
    const lap = Math.floor(j / course.length)
    const key = course[j - lap * course.length]
    for (let axis = 0; axis < 5; axis++) {
      const a = key[axis] - (axis === 3 ? lap * 360 : 0)
      values[axis] += (a * weights[k]) / 6
      if (axis === 3) panRate += (a * slope[k]) / (6 * interval)
    }
  }
  const [x, y, z, heading, tilt] = values
  const yaw = heading * radians,
    pitch = tilt * radians
  // A damped gimbal lets through at most four degrees of bank.
  const roll = -4 * radians * Math.tanh(panRate / 23)
  return { x, y, z, yaw, pitch, roll }
}
