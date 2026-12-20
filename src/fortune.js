import * as T from 'three'

// Depths of the cap, head, cheeks, ears, nose, shoulders, fish, bag, fists
// and folded legs measured out from the back of the painted shell. Positions
// and radii are in the front elevation's UV space, with v down the image.
const volumes = [
  [0.49, 0.135, 0.133, 0.17, 1.36],
  [0.49, 0.286, 0.181, 0.165, 2.1],
  [0.416, 0.295, 0.085, 0.067, 0.4],
  [0.57, 0.295, 0.085, 0.067, 0.4],
  [0.493, 0.249, 0.05, 0.039, 0.71],
  [0.337, 0.293, 0.066, 0.099, 0.63],
  [0.655, 0.293, 0.066, 0.099, 0.63],
  [0.485, 0.592, 0.52, 0.377, 1.39],
  [0.157, 0.35, 0.1, 0.198, 0.63],
  [0.29, 0.529, 0.208, 0.195, 1.48],
  [0.36, 0.555, 0.121, 0.114, 0.58],
  [0.749, 0.567, 0.215, 0.214, 1.88],
  [0.801, 0.343, 0.171, 0.113, 0.83],
  [0.211, 0.6, 0.121, 0.091, 1.06],
  [0.815, 0.578, 0.116, 0.099, 1.04],
  [0.196, 0.845, 0.201, 0.181, 1.72],
  [0.816, 0.845, 0.199, 0.171, 1.72],
  [0.508, 0.833, 0.234, 0.221, 0.99],
]

export function fortune({ app, maps, quad }, center) {
  const n = 144,
    stride = n + 1
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = stride
  const ctx = canvas.getContext('2d')
  ctx.drawImage(maps.fortune.image, 0, 0, stride, stride)
  const { data } = ctx.getImageData(0, 0, stride, stride)
  // Distance to silhouette in grid cells. Round the edges back into the
  // casting, including the concave outline of the tail and the sack.
  const edge = new Float32Array(stride * stride)
  for (let y = 1; y < n; y++)
    for (let x = 1; x < n; x++) {
      const k = y * stride + x
      if (data[4 * k + 3] > 120) edge[k] = 1 + Math.min(edge[k - 1], edge[k - stride])
    }
  for (let i = n * stride - 1; i > stride; i--)
    edge[i] = Math.min(edge[i], 1 + Math.min(edge[i + 1], edge[i + stride]))

  const vertices = [],
    uv = [],
    indices = []
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const k = j * stride + i,
        u = i / n,
        v = j / n
      let depth = 0.67
      for (const [x, y, w, h, d] of volumes) {
        const r = 1 - ((u - x) / w) ** 2 - ((v - y) / h) ** 2
        if (r > 0) depth += d * r * r
      }
      const bevel = Math.sqrt(1 - Math.max(0, 1 - edge[k] / 8) ** 2)
      vertices.push(
        -12.25 + 2.6 * (1 - v) + bevel * depth * 0.52,
        36.64 - v * 16.65 - 0.35 * depth * bevel * (1 - v),
        center + (0.5 - u) * 14.17
      )
      uv.push(u, 1 - v)
      if (i && j && (edge[k] || edge[k - 1] || edge[k - stride] || edge[k - stride - 1])) {
        indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
      }
    }
  // Turn the rim back to the mounting wall. Sample the edge enamel for
  // the visible sides when viewed along the river or from a passing car.
  const point = (k) => vertices.slice(k * 3, k * 3 + 3)
  function rim(k, l) {
    const a = point(k),
      b = point(l)
    const rear = ([, y, z]) => [-14.61, y, center + (z - center) * 0.95]
    const color = Array.from(data.subarray(4 * k, 4 * k + 3), (v) => v / 360)
    quad([a, b, rear(b), rear(a)], color)
  }
  for (let k = stride; k < n * stride; k++) {
    if (edge[k] !== 1) continue
    if (edge[k + 1] === 1 && (!edge[k + stride] || !edge[k - stride])) rim(k, k + 1)
    if (edge[k + stride] === 1 && (!edge[k - 1] || !edge[k + 1])) rim(k, k + stride)
    for (const side of [-1, 1])
      if (edge[k + stride + side] === 1 && !edge[k + side] && !edge[k + stride]) rim(k, k + stride + side)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const finish = new T.ShaderMaterial({
    uniforms: { enamel: { value: maps.fortune }, clip: app.shared.clip },
    vertexShader: `
      varying vec3 P,N;
      varying vec2 v;
      void main(){
        P=position; N=normal; v=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader: `
      uniform sampler2D enamel;
      uniform float clip;
      varying vec3 P,N;
      varying vec2 v;
      void main(){
        if(P.y < clip) discard;
        vec4 paint=texture2D(enamel,v);
        if(paint.a < .48) discard;
        vec3 n=normalize(N), eye=normalize(cameraPosition-P);
        vec3 color=paint.rgb*vec3(.918,.926,.864)*(.79+.23*n.x);
        for(int i=-1;i<=1;i++) {
          vec3 ray=vec3(-8.1,19.24,${center.toFixed(2)}+float(i)*4.62)-P;
          vec3 light=normalize(ray);
          float cone=pow(max(0.,-light.y),5.);
          float glint=pow(max(0.,dot(n,normalize(eye+light))),36.);
          color+=vec3(1.,.94,.58)*(.119*paint.rgb*cone*(.6+max(0.,dot(n,light)))+.17*glint);
        }
        float fog=1.-exp(-max(0.,distance(P,cameraPosition)-12.)*.004);
        gl_FragColor=vec4(mix(color,vec3(.115,.122,.217),fog),1.);
      }`,
  })
  const sculpture = new T.Mesh(geometry, finish)
  sculpture.name = 'Ebisu • painted relief'
  app.scene.add(sculpture)
}
