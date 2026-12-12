import * as THREE from 'three'
import terrainSource from './art/terrain.json'
/* 双层行政区地形。水平坐标等距展开。海拔按展示视距夸张，站点仅为城市级示意。 */
// Reuse one GPU context across route changes. No project data is cached here.
let root,
  owner,
  zoom = 1
const $ = (q) => root.querySelector(q)
const palette = ['#57dbfb', '#86acff', '#4de2b6', '#f6bf77', '#9bd0fa']
const T = THREE,
  pi = Math.PI,
  rad = pi / 180,
  clamp = (x, l, r) => Math.min(r, Math.max(l, x))
const records = {},
  decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const cfg = {
  cn: { x: 960, y: 476, w: 1140, h: 785, width: 1012, height: 774, rise: 32, base: 45, tilt: 36, segments: [242, 162] },
  sx: { x: 662, y: 522, w: 826, h: 852, width: 466, height: 838, rise: 39, base: 55, tilt: 35, segments: [134, 226] },
}
const sceneHTML = (prov) => `<div class="terrain-host ${prov ? 'regional' : 'national-map'}" aria-label="${
  prov ? '陕西省' : '全国'
}三维地形">
 <div class="earth"></div><div class="geo-words" aria-hidden="true"></div>
 <div class="terrain-touch" role="group" tabindex="0" aria-label="三维地形，拖动旋转，双击复位。方向键调整，回车复位。"></div>
 <button type="button" class="orient" title="拖动地图调整视角，双击地图或点击指南针复位" aria-label="复位地图视角"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="22" fill="#0c325873" stroke="#86c9f866"/><circle cx="28" cy="28" r="25" fill="none" stroke="#58bdf288" stroke-width="2" stroke-dasharray="1 4"/><path fill="#bcfaff" d="M28 9l8 22-8-5-8 5z"/><path fill="#267fcc" d="M28 47l-8-16 8-5 8 5z"/></svg><span>北</span></button>
 <div class="orbit-hint">拖动旋转&emsp;·&emsp;双击复位</div>
 ${
   prov
     ? '<svg class="geo-links" viewBox="0 0 1920 1080" aria-hidden="true"></svg>'
     : '<div class="sea-inset"><small>南海诸岛</small></div><div class="focus-pin" aria-hidden="true"><div></div><i></i></div>'
 }
 </div>`
function sceneData(key) {
  if (records[key]) return records[key]
  const input = terrainSource[key],
    prov = key === 'sx',
    C = cfg[key]
  const { w, h, bbox, grid } = input.height,
    [west, east, south, north] = bbox,
    V = decode(grid)
  const uv = (x, y) => [(x - west) / (east - west), (north - y) / (north - south)]
  const raw = (a, b) => V[clamp(b, 0, h - 1) * w + clamp(a, 0, w - 1)]
  function elev(u, v) {
    const x = u * (w - 1),
      y = v * (h - 1),
      a = Math.floor(x),
      b = Math.floor(y),
      t = x - a,
      f = y - b
    const value = (raw(a, b) * (1 - t) + raw(a + 1, b) * t) * (1 - f) + (raw(a, b + 1) * (1 - t) + raw(a + 1, b + 1) * t) * f
    return Math.pow(value / 255, 0.82) * C.rise
  }
  function pos(x, y, dz = 0) {
    const [u, v] = uv(x, y)
    return [(u - 0.5) * C.width, (0.5 - v) * C.height, elev(u, v) + dz]
  }
  function unpack(area) {
    const paths = area.polys.map((p) =>
      p.map((encoded) => {
        const b = decode(encoded),
          d = new DataView(b.buffer),
          r = []
        for (let i = 0; i < b.length; i += 8) r.push([d.getInt32(i, true) / 1e6, d.getInt32(i + 4, true) / 1e6])
        return r
      })
    )
    return { ...area, paths }
  }
  const areas = input.areas.map(unpack),
    outline = unpack(input.boundary)
  const active = areas.find((a) => a.id === '610000')
  const size = prov ? [1120, 1950] : [2176, 1610]
  const create = (sw, sh) => {
    const c = document.createElement('canvas')
    c.width = sw
    c.height = sh
    return c
  }
  const buildShape = (area) => {
    const path = new Path2D()
    for (const poly of area.paths)
      for (const ring of poly) {
        for (const [i, xy] of ring.entries()) {
          const [u, v] = uv(...xy)
          path[i ? 'lineTo' : 'moveTo'](u * size[0], v * size[1])
        }
        path.closePath()
      }
    return path
  }
  // 以真实高程的不同尺度梯度生成山脊明暗。无卫星图片贴图。
  const relief = create(w, h),
    ctx = relief.getContext('2d'),
    pixels = ctx.createImageData(w, h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const n = (j * w + i) * 4,
        ht = raw(i, j) / 255
      const dx = (raw(i - 1, j) - raw(i + 1, j)) * 0.034 + (raw(i - 3, j) - raw(i + 3, j)) * 0.012
      const dy = (raw(i, j - 1) - raw(i, j + 1)) * 0.043 + (raw(i, j - 3) - raw(i, j + 3)) * 0.012
      const light = clamp((0.57 + dx * 0.55 + dy * 0.65) / Math.sqrt(1 + dx * dx + dy * dy) - 0.57, -0.65, 0.45)
      const val = clamp(112 + light * 189 + ht * 44, 0, 255)
      pixels.data[n] = pixels.data[n + 1] = pixels.data[n + 2] = val
      pixels.data[n + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  function paint(gold = false) {
    const surface = create(...size),
      c = surface.getContext('2d'),
      [sw, sh] = size
    const path = gold ? buildShape(active) : buildShape(outline)
    c.save()
    c.clip(path, 'evenodd')
    const grad = c.createLinearGradient(sw * 0.3, 0, sw * 0.67, sh)
    const colors = gold ? ['#ffef96', '#ec9935', '#e58b2a'] : prov ? ['#168fcb', '#0c529a', '#1274b9'] : ['#187ab0', '#0b4389', '#0a62a7']
    colors.forEach((cl, i) => grad.addColorStop(i / 2, cl))
    c.fillStyle = grad
    c.fillRect(0, 0, sw, sh)
    if (!gold) {
      areas.forEach((a, i) => {
        const colors = ['#29abfa30', '#0c1a5c39', '#34a1de39', '#00286958', '#5dbbf32b', '#2473c937']
        c.fillStyle = colors[i % 6]
        c.fill(buildShape(a), 'evenodd')
      })
    }
    c.globalCompositeOperation = 'overlay'
    c.globalAlpha = 0.92
    c.drawImage(relief, 0, 0, sw, sh)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    c.strokeStyle = gold ? '#fffaad4d' : '#81ceff23'
    c.lineWidth = 1
    c.beginPath()
    const step = prov ? 48 : 44
    for (let x = 0; x < sw; x += step) {
      c.moveTo(x, 0)
      c.lineTo(x, sh)
    }
    for (let y = 0; y < sh; y += step) {
      c.moveTo(0, y)
      c.lineTo(sw, y)
    }
    c.stroke()
    const tone = gold ? '#ffdb79' : '#58c7fa'
    if (!gold) {
      c.lineWidth = prov ? 4 : 2.5
      c.strokeStyle = prov ? '#87ecff' : '#7edcff'
      c.shadowColor = '#009fff'
      c.shadowBlur = 9
      areas.forEach((a) => c.stroke(buildShape(a)))
    }
    c.shadowBlur = 28
    c.shadowColor = tone
    c.strokeStyle = gold ? '#fff3b8' : '#9efcff'
    c.lineWidth = prov ? 12 : 8
    c.stroke(path)
    c.shadowBlur = 10
    c.lineWidth = prov ? 6 : 4
    c.strokeStyle = gold ? '#ffe9af' : '#c8ffff'
    c.stroke(path)
    c.restore()
    return surface
  }
  const normal = paint(),
    amber = prov ? null : paint(true)
  const info = { C, key, prov, areas, outline, active, elev, pos, uv, normal, amber }
  return (records[key] = info)
}
let renderer,
  failed = false,
  session
function allocate() {
  if (renderer || failed) return renderer
  try {
    const canvas = document.createElement('canvas'),
      opt = { alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: false }
    const context = canvas.getContext('webgl2', opt) || canvas.getContext('webgl', opt)
    if (!context) throw new Error('WebGL unavailable')
    renderer = new T.WebGLRenderer({ ...opt, canvas, context })
    renderer.setClearColor(0, 0)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      failed = true
      if (session) {
        session.use2d()
        session.draw()
      }
    })
  } catch (e) {
    failed = true
  }
  return renderer
}
const topVertex = `varying vec2 p; varying vec3 n;varying float h;
 void main(){p=uv;n=normalize(normalMatrix*normal);h=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const topFrag = `uniform sampler2D skin;uniform float sweep;uniform float gold;uniform float intensity;
 varying vec2 p;varying vec3 n;varying float h;
 void main(){
 vec4 c=texture2D(skin,p);if(c.a<.4)discard;
 float nx=dot(normalize(n),normalize(vec3(-.47,.76,.65)));
 float beam=pow(max(0.,1.-abs(p.x+p.y*.2-sweep)*6.),3.);
 float spec=pow(max(0.,dot(normalize(n),normalize(vec3(-.18,.78,.66)))),12.);
 vec3 ice=c.rgb*(.75+.34*nx)+vec3(.05,.17,.22)*spec;
 float g=clamp(dot(c.rgb,vec3(.12,.65,.23)),0.,1.);
 vec3 warm=mix(vec3(.78,.31,.028),vec3(1.,.9,.47),g*1.14)+vec3(.24,.2,.06)*spec;
 vec3 lit=mix(ice,warm,gold);
 lit+=beam*vec3(.09,.2,.23)+mix(vec3(0.,.03,.075),vec3(.04,.015,.0),gold);
 gl_FragColor=vec4(lit,intensity);
 }`
const sideVertex = `varying vec2 st; varying float light; void main(){st=uv;light=.5+.5*dot(normalize(normalMatrix*normal),normalize(vec3(-.38,.7,.58)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const sideFrag = `uniform float gold;uniform float intensity;varying vec2 st;varying float light;
 void main(){float v=st.y;
 vec3 deep=mix(vec3(.012,.105,.29),vec3(.49,.157,.018),gold);
 vec3 top=mix(vec3(.055,.63,.92),vec3(1.,.67,.09),gold);
 vec3 neon=mix(vec3(.21,.94,1.),vec3(1.,.92,.51),gold);
 vec3 c=mix(deep,top,pow(v,2.3))*(.63+light*.54);
 c+=top*.117*pow(abs(sin(st.x*540.)),4.);
 c*=.64+.36*smoothstep(.1,.32,v);
 c+=neon*(.81*smoothstep(.95,.999,v)+.95*(1.-smoothstep(0.,.035,abs(v-.17)))+.41*(1.-smoothstep(0.,.03,abs(v-.06))));
 c+=top*.29*(1.-smoothstep(0.,.12,abs(v-.20)));
 gl_FragColor=vec4(c,intensity); }`
// 同一块陕西地形在全国坐标与省级坐标之间连续变换。全程只有一个渲染器和一台相机。
let world
const mix = (a, b, t) => a + (b - a) * t
const curve = (t) => t * t * (3 - 2 * t)
const ramp = (t, a, b) => curve(clamp((t - a) / (b - a), 0, 1))
const views = { cn: [0, cfg.cn.tilt], sx: [0, cfg.sx.tilt] }
function buildLayer(info) {
  const { C, prov, normal, outline, elev, pos } = info
  const layer = new T.Group()
  const add = (geometry, material, order) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    layer.add(mesh)
  }
  const [cols, rows] = C.segments,
    plane = new T.PlaneGeometry(C.width, C.height, cols, rows)
  const P = plane.attributes.position,
    UV = plane.attributes.uv
  for (let i = 0; i < P.count; i++) P.setZ(i, elev(UV.getX(i), 1 - UV.getY(i)))
  plane.computeVertexNormals()
  const skin = new T.CanvasTexture(normal)
  skin.anisotropy = 2
  const uniforms = { skin: { value: skin }, gold: { value: 0 }, sweep: { value: 2 }, intensity: { value: 1 } }
  add(plane, new T.ShaderMaterial({ uniforms, transparent: !prov, vertexShader: topVertex, fragmentShader: topFrag }), 0)
  const xyz = [],
    uv = []
  for (const poly of outline.paths)
    for (const ring of poly) {
      const path = ring.filter((p) => p[1] >= 17)
      if (path.length < 3) continue
      let run = 0
      // 小岛保留平面轮廓，避免悬空的点被拉成一列尖刺。
      const bounds = path.reduce(
        ([l, r, b, t], [x, y]) => [Math.min(l, x), Math.max(r, x), Math.min(b, y), Math.max(t, y)],
        [180, 0, 90, 0]
      )
      const span = (bounds[1] - bounds[0]) * (bounds[3] - bounds[2])
      if (!prov && span < 0.13) continue
      for (let i = 1; i < path.length; i++) {
        const a = pos(...path[i - 1], 0.15),
          b = pos(...path[i], 0.15),
          bottom = -C.base
        const next = run + Math.hypot(a[0] - b[0], a[1] - b[1]) / C.width
        const v = [a[0], a[1], bottom],
          w = [b[0], b[1], bottom]
        xyz.push(...v, ...w, ...a, ...w, ...b, ...a)
        uv.push(run, 0, next, 0, run, 1, next, 0, next, 1, run, 1)
        run = next
      }
    }
  const wall = new T.BufferGeometry()
  wall.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  wall.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  wall.computeVertexNormals()
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    transparent: !prov,
    vertexShader: sideVertex,
    fragmentShader: sideFrag,
  })
  material.forceSinglePass = true
  add(wall, material, 1)
  return { layer, uniforms }
}
function landscape() {
  if (world) return world
  const scene = new T.Scene(),
    pivot = new T.Group()
  const c = sceneData('cn'),
    s = sceneData('sx')
  const cn = buildLayer(c),
    sx = buildLayer(s)
  const [west, east, south, north] = terrainSource.sx.height.bbox
  const [dx, dy] = c.pos((west + east) / 2, (south + north) / 2)
  const [x1, y1] = c.pos(west, south),
    [x2, y2] = c.pos(east, north)
  const kx = (x2 - x1) / s.C.width,
    ky = (y2 - y1) / s.C.height,
    kz = (c.C.rise / s.C.rise) * Math.pow(terrainSource.sx.height.max / terrainSource.cn.height.max, 0.82)
  scene.add(pivot)
  pivot.add(cn.layer, sx.layer)
  const cam = new T.OrthographicCamera(-960, 960, 500, -500, 1, 10000)
  cam.up.set(0, 0, 1)
  function render(gl, p, yaw, tilt, vp) {
    const b = tilt * rad,
      sxWidth = kx ** (1 - p),
      sxHeight = ky ** (1 - p)
    const coast = 1 - ramp(p, 0.17, 0.72)
    const left = mix(cfg.cn.x, cfg.sx.x, p),
      top = mix(cfg.cn.y, cfg.sx.y, p)
    // 以两级地图的地理包围盒对齐缩放，保持省界同一锚点。外圈退去，陕西只改变材质和高程比例。
    const hx = dx * (1 - p),
      hy = dy * (1 - p)
    sx.layer.scale.set(sxWidth, sxHeight, mix(kz, 1, p))
    sx.layer.position.set(hx, hy, 26 * (1 - p))
    sx.uniforms.gold.value = 1 - ramp(p, 0.2, 0.8)
    sx.uniforms.sweep.value = p > 0 && p < 1 ? p * 1.85 - 0.35 : 2
    cn.layer.visible = coast > 0.001
    cn.uniforms.intensity.value = coast
    cn.layer.scale.set(sxWidth / kx, sxHeight / ky, 1)
    cn.layer.position.set(hx - (dx * sxWidth) / kx, hy - (dy * sxHeight) / ky, -120 * (1 - coast))
    pivot.position.set(left - vp.x, (vp.y - top) / Math.cos(b), 0)
    pivot.rotation.z = yaw * rad
    cam.left = -vp.w / 2
    cam.right = vp.w / 2
    cam.top = vp.h / 2
    cam.bottom = -vp.h / 2
    cam.position.set(0, -4600 * Math.sin(b), 4600 * Math.cos(b))
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    gl.render(scene, cam)
  }
  return (world = { render })
}
const shortName = (s) => s.replace(/(特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|省|市)$/, '')
const nc = {
  北京: [115.65, 41.07],
  天津: [118.5, 39.58],
  河北: [115.02, 38.2],
  甘肃: [102.5, 38.6],
  内蒙古: [116.1, 44.5],
  辽宁: [122.45, 41.43],
  上海: [122.4, 31.27],
  江苏: [119.37, 33.31],
  香港: [115.19, 21.88],
  澳门: [112.43, 21.04],
  宁夏: [106.2, 37.8],
  山西: [112.45, 36.45],
  陕西: [108.9, 34.77],
  海南: [109.75, 19.1],
  重庆: [107.37, 30.1],
  浙江: [120.14, 29.36],
}
const pc = {
  榆林: [109.56, 37.8],
  延安: [109.45, 36.21],
  西安: [108.77, 33.87],
  铜川: [109.04, 35.3],
  渭南: [109.81, 34.97],
  咸阳: [108.26, 34.88],
  汉中: [107.07, 33.01],
  安康: [108.96, 32.69],
  商洛: [110.24, 33.56],
  宝鸡: [107.07, 34.11],
}
const anchor = {
  13: [109.58, 38.12],
  '06': [109.43, 36.55],
  '03': [107.1, 34.42],
  '08': [108.49, 34.14],
  11: [108.93, 34.3],
  12: [109.27, 34.09],
}
function sea(s) {
  const box = $('.sea-inset')
  const c = document.createElement('canvas')
  c.width = 264
  c.height = 326
  box.prepend(c)
  const g = c.getContext('2d')
  g.fillStyle = '#124575'
  g.strokeStyle = '#64cbef'
  g.lineWidth = 1.3
  for (const area of s.areas)
    for (const p of area.paths)
      for (const r of p) {
        g.beginPath()
        for (let i = 0; i < r.length; i++) g[i ? 'lineTo' : 'moveTo']((r[i][0] - 104) * 12.8, (25 - r[i][1]) * 14.5)
        g.closePath()
        g.fill()
        g.stroke()
      }
}
function labels(s) {
  const layer = $('.geo-words'),
    coords = s.prov ? pc : nc,
    items = []
  for (const a of s.areas) {
    if (!a.name) continue
    const name = shortName(a.name),
      xy = coords[name] || a.position
    if (!xy) continue
    const label = document.createElement('span')
    label.textContent = name
    const focus = !s.prov && a.id === '610000'
    label.className = 'region-name' + (focus ? ' core-name' : '') + (['香港', '澳门', '天津', '北京', '上海'].includes(name) ? ' tiny' : '')
    layer.append(label)
    items.push({ label, name, p: s.pos(...xy, focus ? 26 : 0) })
  }
  if (!s.prov) sea(s)
  return items
}
function leads(s) {
  if (!s.prov) return []
  const stage = $('.geo-links')
  stage.replaceChildren()
  return owner.visibleSites.map(({ slot: id, k, x, y, point, project }) => {
    const el = root.querySelector('.site[data-page="' + id + '"]')
    const color = k === 4 ? '#ffcc7f' : palette[k]
    stage.insertAdjacentHTML(
      'beforeend',
      `<g class="lead" style="--ray:${color}"><path class="under"/><path class="run" ${
        k === 4 ? 'stroke-dasharray="6 5"' : ''
      }/><path class="glint" pathLength="1" stroke-dasharray=".14 1.3"/><g class="station-dot"><circle r="12"/><circle r="7"/><circle r="3.5"/></g></g>`
    )
    const group = stage.lastElementChild
    group.lastElementChild.dataset.pin = project.id
    group.lastElementChild.onclick = (e) => {
      e.stopPropagation()
      if (owner && !owner.moving) owner.select(project.id, e)
    }
    el.onmouseenter = el.onfocus = () => group.classList.add('lit')
    el.onmouseleave = el.onblur = () => group.classList.remove('lit')
    return { el, id, x, y, p: s.pos(...point), node: group.lastElementChild, paths: [...group.querySelectorAll('path')] }
  })
}
function enter(key) {
  const info = sceneData(key),
    { C, prov } = info,
    container = $('.earth'),
    surface = $('.terrain-touch'),
    compass = $('.orient'),
    arrow = compass.querySelector('svg')
  const texts = labels(info),
    marker = $('.focus-pin'),
    access = $('.map-go')
  let pins = leads(info),
    [yaw, tilt] = views[key],
    anim = 0,
    frame = 0,
    pressed,
    gl,
    canvas,
    soft,
    low = false,
    abort
  const wide = { x: 960, y: 580, w: 1920, h: 1000 }
  let box = C
  const host = $('.terrain-host')
  function place(V) {
    box = V
    Object.assign(container.style, { left: V.x - V.w / 2 + 'px', top: V.y - V.h / 2 + 'px', width: V.w + 'px', height: V.h + 'px' })
  }
  // 两级都使用同一尺寸的绘图缓冲区，过渡时不重复销毁显存中的附件。
  place(wide)
  function use2d() {
    low = true
    place(C)
    canvas = document.createElement('canvas')
    canvas.width = C.w
    canvas.height = C.h
    soft = canvas.getContext('2d')
    container.replaceChildren(canvas)
    host.dataset.renderer = 'canvas'
  }
  function size() {
    if (low) return
    const dpr = clamp((window.devicePixelRatio || 1) * zoom, 0.82, 1.25)
    if (gl.domElement.width !== Math.floor(box.w * dpr) || gl.domElement.height !== Math.floor(box.h * dpr) || gl.getPixelRatio() !== dpr)
      gl.setDrawingBufferSize(box.w, box.h, dpr)
  }
  gl = allocate()
  if (gl && !failed) {
    try {
      landscape()
      canvas = gl.domElement
      container.replaceChildren(canvas)
      size()
      host.dataset.renderer = 'webgl'
    } catch (e) {
      use2d()
    }
  } else use2d()
  function project([x, y, z]) {
    const ang = yaw * rad,
      b = tilt * rad
    return [
      C.x + (x * Math.cos(ang) - y * Math.sin(ang)),
      C.y - ((x * Math.sin(ang) + y * Math.cos(ang)) * Math.cos(b) + (low ? (z > 26 ? 30 : 6) : z) * Math.sin(b)),
    ]
  }
  function fallback() {
    const c = soft
    c.clearRect(0, 0, C.w, C.h)
    c.save()
    c.translate(C.w / 2, C.h / 2)
    c.scale(1, Math.cos(tilt * rad))
    const plate = (tex, dy) => {
      c.save()
      c.translate(0, dy * Math.tan(tilt * rad))
      c.rotate(-yaw * rad)
      c.drawImage(tex, -C.width / 2, -C.height / 2, C.width, C.height)
      c.restore()
    }
    c.globalAlpha = 0.63
    for (let j = 38; j > 0; j -= 6) plate(info.normal, j)
    c.globalAlpha = 1
    plate(info.normal, -6)
    if (!prov) plate(info.amber, -30)
    c.restore()
  }
  function draw() {
    if (low) fallback()
    else world.render(gl, prov ? 1 : 0, yaw, tilt, box)
    arrow.style.transform = 'rotate(' + -yaw + 'deg)'
    const points = prov ? Object.fromEntries(Object.entries(anchor).map(([k, v]) => [k, project(info.pos(...v))])) : null
    const taken = []
    for (const { label, name, p } of texts) {
      let [x, y] = project(p)
      if (prov) {
        if (name === '宝鸡') {
          [x, y] = points['03']
          y += 27
        }
        if (name === '榆林') {
          [x, y] = points['13']
          y += 28
        }
        if (name === '延安') {
          [x, y] = points['06']
          y += 28
        }
        if (name === '西安') {
          x = points['11'][0] - 9
          y = Math.max(...['08', '11', '12'].map((id) => points[id][1])) + 24
        }
      } else {
        const w = name.length * 9 + 3
        for (const [a, b, d] of taken) if (Math.abs(a - x) < d + w && Math.abs(y - b) < 21) y = b + (y < b ? -21 : 21)
        taken.push([x, y, w])
      }
      label.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`
    }
    if (!prov) {
      const [x, y] = project(info.pos(108.91, 36.01, 26))
      for (const el of [marker, access]) {
        el.style.left = x + 'px'
        el.style.top = y + 'px'
      }
    } else
      for (const { id, x, y, node, p, paths } of pins) {
        const [a, b] = project(p),
          fromY = y + 41
        const path =
          id === '11'
            ? `M${x} ${fromY} H${a + 157} L${a + 105} ${b - 25} L${a} ${b}`
            : id === '12'
            ? `M${x} ${fromY} H${a + 158} L${a + 129} ${b + 18} L${a} ${b}`
            : id === '08'
            ? `M${x} ${fromY} H${x + (a - x) * 0.5} L${a - 48} ${b - 38} L${a} ${b}`
            : `M${x} ${fromY} H${x + (a - x) * 0.56} L${a} ${b}`
        for (const el of paths) el.setAttribute('d', path)
        node.setAttribute('transform', `translate(${a} ${b})`)
        owner.followPin(node, a, b)
      }
  }
  function later() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        draw()
      })
  }
  function stop() {
    cancelAnimationFrame(anim)
    cancelAnimationFrame(frame)
    frame = anim = 0
    if (abort) {
      abort(false)
      abort = null
    }
    host.classList.remove('flying')
  }
  function turn(dx, dy) {
    if (owner.moving) return
    stop()
    yaw = clamp(yaw + dx, prov ? -10 : -9, prov ? 10 : 9)
    tilt = clamp(tilt + dy, prov ? 28 : 30, prov ? 54 : 55)
    views[key] = [yaw, tilt]
    later()
  }
  const reset = () => {
    const a = yaw,
      b = tilt
    views[key] = [0, C.tilt]
    stop()
    if (!owner.motion || low) {
      yaw = 0
      tilt = C.tilt
      draw()
      return
    }
    run(330, (t) => {
      yaw = a * (1 - t)
      tilt = b + (C.tilt - b) * t
    })
  }
  function run(duration, step, end = () => {}) {
    const start = performance.now()
    function tick(now) {
      const t = clamp((now - start) / duration, 0, 1)
      step(1 - Math.pow(1 - t, 3), t)
      draw()
      if (t < 1) anim = requestAnimationFrame(tick)
      else {
        anim = 0
        end()
      }
    }
    tick(start)
  }
  function fly() {
    if (!owner.motion || low) return Promise.resolve(true)
    stop()
    views[key] = [yaw, tilt]
    const [a, b] = views.cn,
      [c, d] = views.sx
    const ring = $('.topo-ring'),
      glow = $('.terrain-host')
    host.classList.add('flying')
    place(wide)
    size()
    // 相机轨迹使用对称缓入缓出，返程保留进入时的旋转和俯仰角。
    return new Promise((done) => {
      abort = done
      let start,
        previous,
        elapsed = 0

      function tick(now) {
        if (start === undefined) start = previous = now
        const gap = now - previous

        previous = now
        // 单帧阻塞只延长本次行程，不让相机直接跳过大段地形。
        elapsed = Math.max(elapsed + Math.min(34, gap), (now - start) * 0.6)
        const t = clamp(elapsed / 1190, 0, 1),
          p = curve(prov ? 1 - t : t)
        const angle = mix(a, c, p),
          elevation = mix(b, d, p) + Math.sin(pi * p) * 4
        if (!low) world.render(gl, p, angle, elevation, wide)
        const r = 1 - p
        if (ring) {
          ring.style.transform = `translate(${165 * r}px,${-86 * r}px) scale(${1 + 0.16 * r},${1 + 0.03 * r})`
          ring.style.opacity = 1 - 0.26 * r
        }
        glow.style.setProperty('--balance', p)
        if (t < 1 && !low) anim = requestAnimationFrame(tick)
        else {
          anim = 0
          abort = null
          done(true)
        }
      }
      anim = requestAnimationFrame(tick)
      world.render(gl, prov ? 1 : 0, yaw, tilt, wide)
    })
  }
  // 转动视角时保留当前资料，只有单点地图空白处才关闭。
  let dragged = false
  surface.onpointerdown = (e) => {
    dragged = false
    if (e.button !== 0 || owner.moving || host.classList.contains('flying')) return
    e.preventDefault()
    surface.focus({ preventScroll: true })
    pressed = { id: e.pointerId, x: e.clientX, y: e.clientY, a: yaw, b: tilt }
    surface.setPointerCapture(e.pointerId)
    surface.classList.add('dragging')
  }
  surface.onpointermove = (e) => {
    if (!pressed || e.pointerId !== pressed.id) return
    if (prov && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) dragged = true
    turn(pressed.a - yaw + ((e.clientX - pressed.x) / zoom) * 0.074, pressed.b - tilt + ((e.clientY - pressed.y) / zoom) * 0.115)
  }
  surface.onpointerup = (e) => {
    if (prov || owner.moving || !pressed || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) return
    // 沿省界命中，包含高亮省块的南北两端。
    const rect = root.getBoundingClientRect(),
      x = (e.clientX - rect.left) / zoom,
      y = (e.clientY - rect.top) / zoom
    const shape = new Path2D()
    for (const poly of info.active.paths)
      for (const ring of poly) {
        ring.forEach((pt, i) => shape[i ? 'lineTo' : 'moveTo'](...project(info.pos(...pt, 26))))
        shape.closePath()
      }
    if (info.normal.getContext('2d').isPointInPath(shape, x, y, 'evenodd')) owner.openProvince()
  }
  surface.onlostpointercapture = surface.onpointercancel = () => {
    pressed = null
    surface.classList.remove('dragging')
  }
  surface.onclick = (e) => {
    if (dragged) e.stopPropagation()
  }
  surface.ondblclick = compass.onclick = (e) => {
    if (prov) e.stopPropagation()
    if (!owner.moving && !host.classList.contains('flying')) reset()
  }
  surface.onkeydown = (e) => {
    if (owner.moving || host.classList.contains('flying')) return
    const offset = { ArrowRight: [2, 0], ArrowLeft: [-2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]
    if (offset || e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      if (offset) turn(...offset)
      else reset()
    }
  }
  session = {
    draw,
    fly,
    use2d,
    stop,
    update: () => {
      pins = leads(info)
      if (!owner.moving) draw()
    },
    resize: () => {
      size()
      if (!owner.moving) later()
    },
  }
  draw()
  host.dataset.ready = key
}

export { sceneHTML, palette, anchor, pc }
export function mountMap(vm, board) {
  if (session) session.stop()
  owner = vm
  root = board
  zoom = root.getBoundingClientRect().width / 1920
  enter(vm.prov ? 'sx' : 'cn')
  return {
    update() {
      if (owner === vm) session.update()
    },
    fly() {
      return owner === vm ? session.fly() : Promise.resolve(false)
    },
    resize(scale) {
      if (owner === vm) {
        zoom = scale
        session.resize()
      }
    },
    destroy() {
      if (owner !== vm) return
      session.stop()
      owner = null
      root = null
      session = null
    },
  }
}
