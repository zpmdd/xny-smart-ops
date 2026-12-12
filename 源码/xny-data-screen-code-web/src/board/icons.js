/* 新能源运维图标。64 单位网格。台座只用于大尺寸项目标识。*/
const EnergyGlyphs = (() => {
  const items = {},
    tones = {
      sky: ['#e6ffff', '#8ff4ff', '#23ceff', '#1478ef', '#154688'],
      cobalt: ['#e5fbff', '#a6d6ff', '#65afff', '#465efb', '#253791'],
      tide: ['#edfffc', '#9cffe2', '#38eac3', '#00ae9e', '#055276'],
      gold: ['#fffde3', '#ffe9a0', '#ffc769', '#f18333', '#9d511a'],
      ice: ['#faffff', '#cbedff', '#8fd1fa', '#3a8ece', '#1c5589'],
      lilac: ['#f6f7ff', '#d6dbff', '#a69fff', '#7177ed', '#414489'],
    }
  const gradient = (id, values, v = false) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="1">${values
      .map((color, i) => `<stop offset="${i / (values.length - 1)}" stop-color="${color}"/>`)
      .join('')}</linearGradient>`
  const gradientDefs = (t) => {
    const [f, h, m, b, n] = tones[t]
    return (
      gradient('e' + t + 'A', [f, h, m, b]) +
      gradient('e' + t + 'B', [m, b, n], true) +
      gradient('e' + t + 'C', [f, h, m], true) +
      gradient('e' + t + 'D', [h, m, b], true)
    )
  }
  const color = (s) => (s?.length === 1 ? 'url(#e~' + s + ')' : s || 'none')
  const path = (d, f = null, stroke = null, w = 2, extra = '') =>
    `<path d="${d}" fill="${color(f)}"${stroke ? ` stroke="${color(stroke)}" stroke-width="${w}"` : ''} ${extra}/>`
  const line = (d, c = 'C', w = 3.5) => path(d, 'none', c, w)
  const ellipse = (x, y, rx, ry, f, stroke, w = 1.5) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color(f)}" stroke="${color(stroke)}" stroke-width="${w}"/>`
  const ball = (x, y, r, f, s, w) => ellipse(x, y, r, r, f, s, w)
  const box = (x, y, b, h, r, f, s, w = 2) =>
    `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${color(f)}" stroke="${color(s)}" stroke-width="${w}"/>`
  const g = (s, transform = '', opacity = 1) => `<g transform="${transform}" opacity="${opacity}">${s}</g>`
  const W = '#efffff',
    N = '#062850',
    lit = '#abf9ff'
  const set = (key, name, kind, body, tone = 'sky') => {
    items[key] = { name, kind, tone, raw: body }
  }
  const site = (key, name, s, tone) => set(key, name, '项目类型', s, tone)
  const head = (key, name, s, tone) => set(key, name, '运营指标', s, tone)
  const part = (key, name, s, tone) => set(key, name, '设备与环境', s, tone)
  const ui = (key, name, s, tone) => set(key, name, '定位与交互', s, tone)
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const spark = path('M34 5L13 36H29L24 59L51 26H34L43 5Z', 'C', W, 1.7)
  const panel =
    path('M11 13L54 7L63 37L5 46Z', 'B', 'C', 2.6) +
    line('M8 29L59 22M23 12L21 43M35 10V41M46 9L50 39', lit, 1.7) +
    path('M5 46L63 37V41L5 50Z', 'D')
  const turbine =
    path('M30 24L26 56L37 55L34 24Z', 'A', lit, 1.4) +
    path('M22 55L34 52L44 56L34 60L21 58Z', 'B', 'C', 1.2) +
    repeat(3, (i) => g(path('M31 25L30 9L36 1L37 16Z', 'C', W, 1.1), 'rotate(' + i * 120 + ' 32 27)')) +
    ball(32, 27, 5, 'B', W, 2.6)
  function iso(x, y, w, h, f = 'A') {
    const d = w * 0.43
    return (
      path(`M${x} ${y}l${w} ${d}v${h}l-${w} -${d}Z`, f, 'C', 1.25) +
      path(`M${x + w} ${y + d}l${w} -${d}v${h}l-${w} ${d}Z`, 'B', 'C', 1.25) +
      path(`M${x} ${y}l${w} -${d} ${w} ${d} -${w} ${d}Z`, 'C', W, 1.25)
    )
  }
  site('projects', '项目总数', iso(5, 34, 12, 17) + iso(35, 26, 12, 25) + iso(18, 12, 14, 25) + line('M24 27L31 30M24 33L31 36', N, 2.6))
  site('solar', '集中式光伏', path('M30 36V52L19 54V58L50 54V50L38 51V36Z', 'C') + panel, 'cobalt')
  site(
    'roof',
    '分布式光伏',
    iso(7, 28, 23, 20) +
      path('M34 40L52 32V44L34 52Z', N) +
      line('M13 36L25 41M13 44L25 49', N, 3) +
      line('M39 39V48M46 36V45', lit, 2.5) +
      g(panel, 'translate(0 1) scale(.94 .66)')
  )
  site('wind', '风电项目', turbine, 'ice')
  const cab =
    iso(6, 16, 22, 33) + g(spark, 'translate(9 22) scale(.32 .47)') + line('M34 30L45 25M34 36L45 31M34 42L45 37M34 48L45 43', lit, 2.2)
  site('storage', '储能项目', cab, 'tide')
  site(
    'charge',
    '充电项目',
    path('M11 13L22 7H42L47 12V51L39 56Z', 'B', 'C', 2) +
      box(9, 13, 31, 43, 3, 'A', W, 1.7) +
      box(14, 17, 21, 10, 1, N) +
      line('M46 23Q53 22 53 30V42Q53 49 58 44V16L54 12M58 16H52L48 13', 'C', 3.5) +
      box(5, 54, 39, 5, 2, 'C') +
      path('M26 30L17 42H24L21 51L33 38H26L31 30Z', N),
    'gold'
  )
  head(
    'generation',
    '累计发电量',
    g(ball(32, 32, 24, 'B'), ' ', 0.67) + line('M49 12A26 26 0 0 1 37 58M15 51A26 26 0 0 1 23 7', 'A', 4) + spark
  )
  head(
    'tower',
    '装机容量',
    line('M14 57L24 40L28 13L32 5L36 13L40 40L50 57M10 57H54M19 49L39 38L26 29L37 19M45 49L25 38L38 29L27 19', 'C', 3.1) +
      path('M9 19L20 12H44L55 19ZM4 33L14 26H50L60 33Z', 'A', 'C', 1.3) +
      line('M10 33V39M54 33V39M15 19V23M49 19V23', 'A', 3.4)
  )
  const coins = repeat(3, (k) => {
    const y = 48 - 10 * k
    return path(`M6 ${y - 7}v9c0 9 35 9 35 0v-9Z`, 'B', 'C', 1.6) + ellipse(23.5, y - 7, 17.5, 6.5, 'A', 'C', 1.6)
  })
  head(
    'revenue',
    '估算发电收益',
    coins + ball(41, 39, 18, 'B', 'C', 2.7) + line('M33 30L41 38L49 30M34 39H48M34 45H48M41 38V51', W, 3.3),
    'gold'
  )
  const leaf = path('M9 46C3 24 22 15 54 7Q58 55 25 54Z', 'A', 'C', 2.4) + line('M6 58L43 21M26 38V28M28 36L40 38', W, 3)
  head('benefit', '社会效益', leaf, 'tide')
  head(
    'carbon',
    '二氧化碳减排',
    path('M17 44C1 43 1 22 14 20C20 2 44 3 49 21C62 23 62 43 49 44Z', 'B', 'C', 2.6) +
      line('M31 21V40M23 33L31 41L39 33', W, 4) +
      g(leaf, 'translate(27 26) scale(.6)'),
    'tide'
  )
  head(
    'coal',
    '标煤节约',
    path('M7 27L23 12L43 10L57 26L53 45L27 56L10 48Z', 'B', 'C', 2.2) +
      path('M7 27L23 12L43 10L35 24L18 35Z', 'C') +
      path('M18 35L35 24L46 39L27 56Z', 'A') +
      path('M35 24L43 10L57 26L46 39Z', 'D') +
      line('M7 27L18 35L27 56M18 35L35 24L43 10M35 24L46 39L53 45M46 39L27 56', lit, 1.4),
    'tide'
  )
  head(
    'report',
    '发电量统计',
    path('M7 9V56H59', 'B', 'C', 3.2) +
      box(14, 32, 9, 17, 1, 'D') +
      box(29, 24, 9, 25, 1, 'C') +
      box(44, 15, 9, 34, 1, 'A') +
      line('M15 22L30 11L40 14L55 4', 'C', 2.7)
  )
  head('pulse', '运行监测', box(5, 10, 54, 40, 5, 'B', 'C', 2.8) + line('M9 32H20L27 19L36 42L43 28H55M23 57H41M32 51V57', W, 3.4))
  head(
    'directory',
    '设备档案',
    path('M8 47V11H28L34 17H56V48Z', 'B', 'C', 2.3) + path('M5 23H59L52 53H12Z', 'A', 'C', 1.8) + line('M22 35H44M22 42H36', N, 3.6)
  )
  head(
    'charger-flow',
    '储充累计电量',
    box(10, 10, 41, 44, 5, 'B', 'C', 2.7) + box(18, 5, 23, 6, 1, 'C') + line('M16 25H44L37 18M45 39H17L24 46', W, 3.8),
    'tide'
  )
  head(
    'station-array',
    '场站发电量',
    g(panel, 'translate(1 23) scale(.95 .7)') + ball(42, 14, 8, 'C') + line('M26 14H22M42 3V1M54 14H60M30 5L28 3M54 6L56 4', 'C', 2.8)
  )
  head(
    'environment',
    '环境数据',
    ball(20, 22, 10, 'A') +
      repeat(7, (i) => g(line('M20 6V2', 'C', 3), 'rotate(' + (i * 36 - 110) + ' 20 22)')) +
      path('M18 52C0 50 1 29 18 30C26 13 48 15 49 34C62 33 62 52 49 52Z', 'B', 'C', 3)
  )
  head(
    'ops',
    '运维数据',
    path('M30 4L53 13V28Q53 48 30 60Q7 48 7 28V13Z', 'B', 'C', 2.8) +
      path('M30 10V53Q12 41 12 28V17Z', 'A') +
      line('M20 30L28 38L42 21', W, 4),
    'tide'
  )
  head(
    'inverter',
    '逆变器',
    box(10, 5, 44, 54, 6, 'A', 'C', 2.3) +
      box(15, 12, 34, 26, 3, N) +
      line('M20 26Q26 12 31 25T43 24M18 47H37', 'C', 3) +
      ball(44, 47, 2.6, W)
  )
  head(
    'matrix',
    '监测矩阵',
    path('M6 11H58V54H6Z', 'B', 'C', 2.6) + path('M6 11H58V22H6Z', 'C') + line('M22 22V54M41 22V54M7 38H56', 'C', 2.2)
  )
  head(
    'overview',
    '数据一览',
    path('M7 34A25 25 0 1 1 57 34L51 47H13Z', 'B', 'C', 2.5) +
      line('M16 34A16 16 0 0 1 40 20M32 36L49 18M20 55H44', W, 3.5) +
      ball(32, 35, 5, 'C')
  )
  head(
    'warning',
    '异常状态',
    path('M27 8Q32 2 37 8L60 49Q63 56 54 56H10Q1 56 4 49Z', 'B', 'C', 2.5) + line('M32 22V36', W, 5) + ball(32, 46, 3, W),
    'gold'
  )
  head(
    'trend',
    '曲线趋势',
    line('M7 7V55H59', 'C', 3) +
      path('M11 39L26 24L37 32L55 12V50H11Z', 'B') +
      line('M11 39L26 24L37 32L55 12', 'C', 4) +
      ball(26, 24, 4, W) +
      ball(55, 12, 4, W)
  )

  const clockShape = (day) =>
    box(8, 10, 48, 46, 6, 'B', 'C', 3) +
    line('M9 23H55M20 5V15M44 5V15', 'C', 4) +
    (day
      ? ball(32, 39, 8, 'C') + line('M17 39H19M45 39H47M32 27V28M32 50V51', W, 3)
      : repeat(6, (i) => box(17 + (i % 3) * 12, 30 + Math.floor(i / 3) * 12, 6, 6, 1, i === 2 ? 'A' : 'C')))
  part('daily', '日发电量', clockShape(true))
  part('monthly', '月发电量', clockShape(false))
  part('duration', '时长', ball(32, 35, 22, 'B', 'C', 3) + line('M25 5H39M32 7V13M49 17L53 13M32 20V35L43 39', W, 3.7))
  part(
    'safe',
    '安全生产',
    path('M9 39Q9 18 25 15V10H39V15Q55 18 55 39Z', 'A', 'C', 2) +
      box(4, 39, 56, 9, 3, 'B', 'C', 2.5) +
      line('M25 15L27 31M39 15L37 31', N, 3.3) +
      line('M15 54H49', 'C', 3.2)
  )
  part('normal', '设备完好', ball(32, 32, 24, 'B', 'C', 3) + line('M19 32L28 41L46 22', W, 4.5), 'tide')
  part(
    'bell',
    '今日告警',
    path('M8 47Q14 41 14 28Q14 11 32 10Q50 11 50 28Q50 40 56 47Z', 'B', 'C', 3) +
      line('M32 9V5M25 54Q32 61 39 54M14 12Q8 15 7 24M50 12Q56 15 57 24', 'C', 3.6) +
      line('M32 21V35', W, 3.6)
  )
  part(
    'humidity',
    '湿度',
    path('M32 4Q12 28 12 38A20 20 0 0 0 52 38Q52 27 32 4Z', 'B', 'C', 2.6) +
      line('M26 44L38 29', W, 3.2) +
      ball(26, 31, 2.8, W) +
      ball(38, 42, 2.8, W)
  )
  part(
    'pressure',
    '气压',
    ball(32, 32, 24, 'B', 'C', 3) +
      repeat(7, (i) => g(line('M32 12V16', 'C', 3.1), 'rotate(' + (i * 38 - 114) + ' 32 32)')) +
      line('M32 33L43 23M25 46H39', W, 3.2) +
      ball(32, 33, 4, W)
  )
  part(
    'temperature',
    '温度',
    path('M19 37V12A9 9 0 0 1 37 12V37A14 14 0 1 1 19 37Z', 'B', 'C', 3.2) +
      line('M28 44V21M44 14H52M44 24H49M44 34H52', W, 3.2) +
      ball(28, 45, 6, 'C')
  )
  part('breeze', '风速', line('M10 21H36A8 8 0 1 0 28 13M4 32H50A8 8 0 1 0 43 21M14 43H38A8 8 0 1 1 31 51', 'C', 4.3))
  part(
    'direction',
    '风向',
    ball(32, 32, 24, 'B', 'C', 2.6) + path('M46 15L36 36L16 48L25 26Z', 'A', 'C', 1.9) + path('M46 15L36 36L25 26Z', W)
  )
  part('voltage', '电压', ball(32, 32, 24, 'B', 'C', 3) + line('M19 21L32 45L45 21', W, 4.7))
  part('current', '电流', ball(32, 32, 24, 'B', 'C', 3) + line('M20 45L31 19H33L44 45M25 36H39', W, 4.1))
  part('power', '有功功率', spark)
  part('reactive', '无功功率', ball(32, 32, 24, 'B', 'C', 3) + line('M12 32C20 11 27 14 32 32S45 51 52 32', W, 3.5), 'lilac')
  const batteryShape = box(10, 10, 44, 46, 6, 'B', 'C', 2.7) + box(20, 4, 24, 6, 2, 'C')
  part('in', '储能充电', batteryShape + line('M32 20V45M21 34L32 45L43 34', W, 4.2), 'tide')
  part('out', '储能放电', batteryShape + line('M32 46V20M21 31L32 20L43 31', W, 4.2))
  part(
    'plug',
    '充电枪',
    path('M13 22H51V32Q49 47 32 47Q15 47 13 32Z', 'B', 'C', 3.1) + line('M23 6V21M41 6V21M32 48V58M9 22H55M27 32H37', 'C', 4),
    'gold'
  )
  part(
    'connect',
    '集控接入',
    box(21, 5, 22, 15, 3, 'B', 'C', 2.7) +
      line('M32 20V33M14 42V33H50V42', 'C', 3.6) +
      box(4, 42, 20, 15, 3, 'A', 'C') +
      box(40, 42, 20, 15, 3, 'A', 'C')
  )
  part(
    'chip',
    '登记设备',
    box(12, 12, 40, 40, 5, 'B', 'C', 3) +
      box(23, 23, 18, 18, 2, 'A', 'C') +
      repeat(4, (i) => g(line('M21 5V12M32 5V12M43 5V12', 'C', 3.5), 'rotate(' + 90 * i + ' 32 32)'))
  )
  part('online', '在线', path('M6 55V42H14V55ZM21 55V31H29V55ZM36 55V20H44V55ZM51 55V7H59V55Z', 'A', 'C', 1.8), 'tide')
  part(
    'offline',
    '离线',
    line('M9 9L55 55M6 23Q9 19 14 17M25 12Q43 8 58 23M15 33Q20 28 25 28M37 27Q44 27 49 33M24 42Q31 36 40 42', 'C', 4) + ball(32, 52, 4, W),
    'ice'
  )
  part(
    'robot',
    '清洗设备',
    box(7, 18, 50, 31, 7, 'B', 'C', 3) +
      line('M32 18V8M16 55H47M4 30V37M60 30V37', 'C', 3.3) +
      ball(32, 7, 4, W) +
      ball(22, 32, 4, W) +
      ball(42, 32, 4, W)
  )
  part('soc', '荷电状态', batteryShape + box(18, 36, 28, 12, 2, 'C') + box(18, 21, 28, 10, 2, 'A'), 'tide')
  part('soh', '健康状态', batteryShape + line('M16 33H23L28 23L35 44L41 33H49', W, 3.5), 'tide')
  part('break', '停机', ball(32, 32, 23, 'B', 'C', 3) + box(23, 20, 6, 24, 2, W) + box(35, 20, 6, 24, 2, W), 'ice')
  ui('place', '城市', path('M32 56C24 48 10 34 10 24A22 22 0 1 1 54 24C54 35 41 47 32 56Z', 'B', 'C', 3) + ball(32, 24, 8, 'C'))
  ui(
    'globe',
    '全国总览',
    ball(32, 32, 25, 'B', 'C', 3) + ellipse(32, 32, 11, 25, 'none', 'C', 2.6) + line('M9 22H55M7 33H57M10 44H54', 'C', 2.5)
  )
  ui('layers', '模型布局', path('M5 19L32 5L59 19L32 33Z', 'A', 'C', 2.7) + line('M5 32L32 46L59 32M5 45L32 59L59 45', 'C', 3.8))
  ui('route', '引线布局', line('M10 48L25 16H51', 'C', 4) + ball(10, 48, 7, 'B', W) + ball(51, 16, 7, 'B', W))
  ui(
    'scan',
    '点位详情',
    line('M6 21V7H20M44 7H58V21M6 43V57H20M44 57H58V43', 'C', 4) + ball(32, 32, 14, 'B', 'C', 3) + ball(32, 32, 5, 'C')
  )
  ui('video', '智能监控', box(5, 14, 34, 36, 4, 'B', 'C', 3) + path('M39 25L58 16V48L39 39Z', 'A', 'C', 2.4))
  ui('play', '推进动效', ball(32, 32, 24, 'B', 'C', 3) + path('M26 19L45 32L26 45Z', W))
  ui('export', '导出', line('M32 6V41M19 29L32 42L45 29M9 37V55H55V37', 'C', 4.3))
  ui('next', '进入', line('M22 10L44 32L22 54', 'C', 5))
  ui('close', '关闭', line('M13 13L51 51M51 13L13 51', 'C', 5))
  const body = (it, t = it.tone) => `<g stroke-linecap="round" stroke-linejoin="round">${it.raw.replaceAll('~', t)}</g>`
  const names = Object.keys(items)
  const sprite = () =>
    `<svg aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;pointer-events:none" xmlns="http://www.w3.org/2000/svg"><defs>${Object.keys(
      tones
    )
      .map(gradientDefs)
      .join('')}${names.map((k) => `<symbol id="ev-${k}" viewBox="0 0 64 64">${body(items[k])}</symbol>`).join('')}</defs></svg>`
  const icon = (k, cls = '') => {
    if (!items[k]) throw new Error('不存在的图标 ' + k)
    return `<svg class="eg eg-${k} ${cls}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="#ev-${k}"/></svg>`
  }
  const file = (k) => {
    const it = items[k]
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img"><title>${
      it.name
    }</title><defs>${gradientDefs(it.tone)}</defs>${body(it)}</svg>`
      .replaceAll('id="e', 'id="' + k + '-e')
      .replaceAll('url(#e', 'url(#' + k + '-e')
  }
  if (typeof document !== 'undefined') document.body.insertAdjacentHTML('afterbegin', sprite())
  return { items, names, sprite, icon, file, tones }
})()
/* 屏幕分层和图标语义。纯静态矢量底图，无渲染循环。 */

const kindKeys = ['roof', 'solar', 'storage', 'charge', 'wind']
const hdr = {
  项目总数: 'projects',
  累计发电量: 'generation',
  装机容量: 'tower',
  估算发电收益: 'revenue',
  设备档案: 'directory',
  集中式光伏累计发电量: 'station-array',
  社会效益: 'benefit',
  发电量统计: 'report',
  储充累计电量: 'charger-flow',
  数据一览: 'overview',
  运维数据: 'ops',
  今日环境数据: 'environment',
  总有功功率: 'pulse',
  日发电量: 'daily',
  逆变器数据统计: 'inverter',
  累计发电量趋势: 'report',
  逆变器实时数据: 'matrix',
  现场点位: 'scan',
  逆变器设备数据: 'inverter',
  储能设备数据: 'storage',
  储能信息监测: 'storage',
  运行监测: 'pulse',
  异常状态分析: 'warning',
  在线设备信息: 'online',
  半自动清洗机器人: 'robot',
  充电桩数据: 'charge',
  充电枪状态: 'plug',
  充电桩状态: 'pulse',
  快充桩分布: 'charge',
  近一周充电高峰趋势: 'report',
  当日电流电压趋势: 'trend',
  当日功率趋势: 'power',
  日发电量趋势: 'trend',
  总有功功率趋势: 'pulse',
  风机运行概况: 'wind',
}
const aliases = {
  'map-location': 'globe',
  'arrow-right': 'next',
  'video-play': 'play',
  cpu: 'chip',
  'office-building': 'projects',
  'partly-cloudy': 'carbon',
  coin: 'coal',
  date: 'safe',
  timer: 'duration',
  'circle-check': 'normal',
  bell: 'bell',
  'warning-outline': 'break',
  'light-rain': 'humidity',
  odometer: 'pressure',
  sunny: 'temperature',
  'wind-power': 'breeze',
  position: 'direction',
  'location-outline': 'place',
  tickets: 'scan',
  close: 'close',
  brush: 'robot',
  lightning: 'storage',
  connection: 'plug',
  'video-camera': 'video',
  download: 'export',
  'switch-button': 'offline',
}
const datum = {
  发电量: 'generation',
  风速: 'breeze',
  总装机容量: 'tower',
  集控接入容量: 'connect',
  累计上网: 'connect',
  总有功功率: 'power',
  总无功功率: 'reactive',
  节约电费: 'revenue',
  累计发电量: 'generation',
  今日发电量: 'daily',
  本月发电量: 'monthly',
  当日总发电量: 'daily',
  当月总发电量: 'monthly',
  总发电量: 'generation',
  总收益: 'revenue',
  储能有功功率: 'power',
  方阵额定功率: 'tower',
  方阵额定容量: 'storage',
  剩余可放电量: 'out',
  剩余可充电量: 'in',
  柜体温度: 'temperature',
  最高电压值: 'voltage',
  最低电压值: 'voltage',
  最高温度: 'temperature',
  最低温度: 'temperature',
  直流母线功率: 'power',
  直流母线电压: 'voltage',
  直流母线电流: 'current',
  '储能系统 SOC': 'soc',
  '储能系统 SOH': 'soh',
  总数: 'charge',
  使用中: 'plug',
  空闲中: 'break',
  快充: 'power',
  慢充: 'duration',
  在线率: 'online',
  使用率: 'plug',
  良好率: 'normal',
  故障率: 'warning',
  当前风速: 'breeze',
  平均风速: 'breeze',
  日发电量: 'daily',
  月发电量: 'monthly',
  年发电量: 'report',
  有功功率: 'power',
  风机台数: 'wind',
  并网台数: 'connect',
  故障台数: 'warning',
  通讯中断: 'offline',
  当前在线设备: 'online',
  当前离线设备: 'offline',
  设备总数量: 'chip',
  安全生产: 'safe',
  安全发电: 'duration',
  年利用小时: 'duration',
  设备完好率: 'normal',
  今日告警: 'bell',
  故障停机: 'break',
}
const crest = (() => {
  const ticks = Array.from(
    { length: 14 },
    (_, i) => `<path d="M${425 + i * 9} 51l5 9" stroke="#5adeff" stroke-width="2" opacity="${0.08 + i * 0.024}"/>`
  ).join('')
  return `<svg class="crest" viewBox="0 0 1920 102" aria-hidden="true"><defs>
 <linearGradient id="aura-1" x2="0" y2="1"><stop stop-color="#082140" stop-opacity=".14"/><stop offset=".82" stop-color="#114a86" stop-opacity=".56"/><stop offset="1" stop-color="#2dbdf8" stop-opacity=".74"/></linearGradient>
 <linearGradient id="aura-2"><stop stop-color="#297bba" stop-opacity="0"/><stop offset=".59" stop-color="#49cafa" stop-opacity=".65"/><stop offset=".79" stop-color="#b9ffff"/><stop offset="1" stop-color="#4e9ddd" stop-opacity=".44"/></linearGradient>
 <radialGradient id="aura-3"><stop stop-color="#52ebff" stop-opacity=".64"/><stop offset="1" stop-color="#068bd9" stop-opacity="0"/></radialGradient>
 <linearGradient id="aura-4"><stop stop-color="#166ddd" stop-opacity=".04"/><stop offset=".82" stop-color="#299dfb" stop-opacity=".43"/><stop offset="1" stop-color="#a1f6ff"/></linearGradient>
 <g id="wing"><path d="M0 71H397L414 56H538L556 72H633L652 88H960" fill="none" stroke="url(#aura-2)" stroke-width="1.4"/>
 <path d="M0 77H409L419 68H523L544 81H611" stroke="#57c0ef" opacity=".31" fill="none"/>
 <path d="M276 40H552L588 64H621L642 79H556L538 61H409L399 68H276Z" fill="url(#aura-4)" opacity=".39"/>
 <path d="M425 38H553L584 60H603L614 70H575L545 51H425Z" fill="url(#aura-4)"/>
 <path d="M424 37H553L585 59H606" stroke="url(#aura-2)" stroke-width="2" fill="none"/>
 <path d="M611 24L645 65H638L603 24Z" fill="#50cefa" opacity=".19"/><path d="M594 24L627 65H615L582 24Z" fill="#42bffd" opacity=".55"/><path d="M571 24L603 65H597L563 24Z" fill="#71edff"/>
 <path d="M35 76H147L150 73H38Z" fill="#39dafa" opacity=".61"/>${ticks}</g></defs>
 <path d="M540 0L652 84H1268L1380 0Z" fill="url(#aura-1)"/><path d="M586 0L668 76H1252L1334 0" stroke="#5bceff" stroke-opacity=".25" fill="none"/>
 <use href="#wing"/><use href="#wing" transform="translate(1920 0) scale(-1 1)"/>
 <ellipse cx="960" cy="84" rx="364" ry="16" fill="url(#aura-3)"/><path d="M709 84H1211" stroke="#c5ffff" stroke-width="1.5" opacity=".81"/><path d="M884 91H1036L1022 95H898Z" fill="#56d2ff" opacity=".56"/></svg>`
})()
const landscape = (() => {
  const run = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const mesh = run(
    36,
    (i) =>
      `<path d="M-130 ${675 + i * 5}Q250 ${467 + i * 7} 579 ${760 + i * 3}T1360 ${696 + i * 6}T2100 ${682 + i * 4}" fill="none" stroke="${
        i % 7 === 0 ? '#409dee' : '#399cf6'
      }" opacity="${i % 7 === 0 ? 0.13 : 0.053}" stroke-width="1"/>`
  )
  const field = run(
    125,
    (i) =>
      `<circle r="${i % 3 === 1 ? 1.3 : 0.8}" cx="${(i * 446.39 + 90) % 1920}" cy="${(i * 67.71 + 110) % 980}" fill="#65d5f5" opacity="${
        (i % 6) * 0.046
      }"/>`
  )
  const rails =
    run(62, (i) => `<path d="M${665 + (i - 24) * 12} 535L${665 + (i - 24) * 89} 1030"/>`) +
    run(24, (i) => `<path d="M0 ${535 + i * 4 + i * i * 0.8}H1920"/>`)
  const half = `<g id="fpBase"><path d="M0 1067H366L382 1074H744L777 1064H960" stroke="url(#aura-2)" stroke-width="1.2" fill="none"/><path d="M0 1071H176L184 1076H0" fill="#3c9cdf" opacity=".52"/><path d="M785 1071H960" stroke="#40e4fc" stroke-width="2" opacity=".43"/></g>`
  return `<svg class="landscape" viewBox="0 0 1920 1080" aria-hidden="true"><defs><linearGradient id="fade-net" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient><mask id="net-mask"><rect x="0" y="535" width="1920" height="545" fill="url(#fade-net)"/></mask>
 <pattern id="grid-dot" width="29" height="29" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r="1" fill="#79cdfc" opacity=".135"/></pattern>
 <radialGradient id="bed-light"><stop stop-color="#1cbffc" stop-opacity=".25"/><stop offset=".51" stop-color="#0c94f1" stop-opacity=".12"/><stop offset="1" stop-color="#066bd3" stop-opacity="0"/></radialGradient>
 </defs>
 <g class="surface"><rect width="1920" height="1080" fill="url(#grid-dot)" opacity=".61"/>
 <g stroke="#3898e6" stroke-width="1" opacity=".22" mask="url(#net-mask)">${rails}</g>${field}<g class="hills">${mesh}</g></g>
 <g class="topo-ring" fill="none" stroke="#37b9f6"><ellipse cx="674" cy="781" rx="630" ry="184" fill="url(#bed-light)" stroke="none"/>
 <ellipse cx="674" cy="779" rx="525" ry="154" opacity=".13"/><ellipse cx="674" cy="779" rx="510" ry="149" stroke-width="8" stroke-dasharray="2 11" opacity=".22"/>
 <ellipse cx="674" cy="779" rx="478" ry="134" opacity=".32"/><ellipse cx="674" cy="779" rx="466" ry="129" stroke-dasharray="70 86 34 160" stroke-width="2.5" opacity=".39"/>
 <ellipse cx="674" cy="779" rx="412" ry="111" opacity=".27"/><ellipse cx="674" cy="779" rx="363" ry="96" stroke-dasharray="4 7" opacity=".35"/>
 <ellipse cx="674" cy="779" rx="291" ry="79" opacity=".25"/></g>
 ${half}<use href="#fpBase" transform="translate(1920 0) scale(-1 1)"/></svg>`
})()

export { hdr, datum, landscape, crest, kindKeys }
export default {
  functional: true,
  props: { name: String },
  render(h, context) {
    const name = context.props.name
    const key = EnergyGlyphs.items[name] ? name : hdr[name] || datum[name] || aliases[name] || 'report'
    const data = context.data
    return h(
      'svg',
      {
        ...data,
        class: [data.class, 'eg', 'eg-' + key],
        attrs: { ...data.attrs, viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' },
      },
      [h('use', { attrs: { href: '#ev-' + key } })]
    )
  },
}
