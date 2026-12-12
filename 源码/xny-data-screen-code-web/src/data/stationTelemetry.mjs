const stationNames = ['主变高压侧有功 P1', '主变高压侧无功 Q1', '总发电量', '日发电量', '月发电量', '年发电量',
  '环境温度', '全辐射', '散辐射', '温度', '湿度', '气压', '直辐射', '风速', '风向', '理论功率', '可用功率']
const inverterNames = ['直流输入功率', '电网AB线电压', '电网BC线电压', '电网CA线电压', '电网A相电流', '电网B相电流',
  '电网C相电流', '功率因数', '电网频率', '有功功率', '无功功率', '视在功率', '机箱内温度', '系统累计发电量',
  '系统日发电量', '逆变器关机故障信息', 'CO₂减排量']
const transformerNames = ['测控装置-高压Ia', '测控装置-高压Ib', '测控装置-高压Ic', '测控装置-低压Ia',
  '测控装置-低压Ib', '测控装置-低压Ic', '测控装置-备用Ua', '测控装置-备用Ub',
  '测控装置-备用Uc', '测控装置-低压Ua', '测控装置-低压Ub', '测控装置-低压Uc',
  '测控装置-备用Uab', '测控装置-备用Ubc', '测控装置-备用Uca', '测控装置-低压Uab',
  '测控装置-低压Ubc']
const collectorNames = ['数据采集器器直流输入总电流', '数据采集器直流输入总功率', '数据采集器电网A相电流', '数据采集器电网B相电流',
  '数据采集器电网C相电流', '数据采集器总有功功率(交流总功率)', '数据采集器总无功功率', '数据采集器总功率因数',
  '数据采集器有功功率设定值', '数据采集器功率因数设定值', '数据采集器无功功率设定值', '数据采集器有功功率调节上限',
  '数据采集器无功功率调节上限', '数据采集器无功功率调节下限', '数据采集器视在功率', '数据采集器总CO2减排',
  '数据采集器受控数']
const numberAt = (row, address) => Number.isFinite(row?.data?.[address]) ? row.data[address] : null
const shown = n => Number.isFinite(n) ? Number(n.toFixed(5)) : '—'
const metric = (label, value, unit = '') => ({ label, value, unit })
const group = (label, childs) => ({ label, childs })
function localTime(iso) {
  const time = Date.parse(iso)
  return Number.isFinite(time) ? new Date(time + 8 * 3600000).toISOString().slice(5, 19).replace('T', ' ') : ''
}
function source(id, label, first, names, snapshot, error) {
  const row = snapshot?.stations?.[id]
  const at = localTime(row?.receivedAt)
  const secondsOld = (Date.parse(snapshot?.serverTime) - Date.parse(row?.receivedAt)) / 1000
  const status = error || (!at ? '等待收数' : secondsOld > 600 ? '最近十分钟未更新' : '已收数')
  const points = names.map((name, index) => ({ name, address: first + index, value: shown(numberAt(row, first + index)) }))
  if (id === '1103') points.push({ name: '09子阵08号逆变器 · 系统累计发电量（快照）',
    address: 20567, value: shown(numberAt(row?.lastSnapshot, 20567)) })
  return { id, label, status, at, fullCount: row?.lastSnapshot?.points, fullAt: localTime(row?.lastSnapshot?.receivedAt), points }
}

const missing = '—'
const periods = ['累计', '今日', '本月', '本年']
const moneyPerKwh = 0.3545
const present = n => Number.isFinite(n) && n >= 0
const decimalFormat = digits => new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: digits })
const decimals = { 2: decimalFormat(2), 5: decimalFormat(5) }
const display = (n, digits = 2) => Number.isFinite(n) ? Number(decimals[digits].format(n)) : missing
export function chinaDate(iso) {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t + 8 * 3600000).toISOString().slice(0, 10) : ''
}
function fresh(at, now) {
  const age = Date.parse(now) - Date.parse(at)
  return age >= 0 && age <= 600000
}

// The gateway's month and year counters started at commissioning of the feed.
// Within a reviewed period, the lifetime register carries generation across this reset.
function periodEnergy(raw, total, date, profile, field, length) {
  if (profile.asOf && date >= profile.asOf.slice(0, length) &&
      date.slice(0, length) === profile.asOf.slice(0, length) && present(profile[field]) && present(profile.generation)) {
    return present(total) && total >= profile.generation ? profile[field] + total - profile.generation : null
  }
  return present(raw) ? raw : null
}

export function stationEnergies(snapshot, station = '1003', today = chinaDate(snapshot?.serverTime)) {
  const sub = snapshot?.stations?.[station]
  const profile = snapshot?.profile || {}
  const date = chinaDate(sub?.receivedAt)
  if (!date || !today || date > today) return [null, null, null, null]
  const total = numberAt(sub, 16387)
  const day = numberAt(sub, 16388)
  return [present(total) ? total : null, date === today && present(day) ? day : null,
    date.slice(0, 7) === today.slice(0, 7) ? periodEnergy(numberAt(sub, 16389), total, date, profile, 'month', 7) : null,
    date.slice(0, 4) === today.slice(0, 4) ? periodEnergy(numberAt(sub, 16390), total, date, profile, 'year', 4) : null]
}

const trend = (title, name, unit, points) => group(title, [{ label: name, unit, childs: points }])
export function stationReadings(snapshot, error = '') {
  const sub = snapshot?.stations?.['1003']
  const profile = snapshot?.profile || {}
  const energy = stationEnergies(snapshot)
  const today = chinaDate(snapshot?.serverTime)
  const measured = fresh(sub?.receivedAt, snapshot?.serverTime)
  const current = key => measured ? numberAt(sub, key) : null
  const capacity = profile.capacityMW
  const safetyElapsed = (Date.parse(today) - Date.parse(profile.asOf)) / 86400000
  const safety = present(safetyElapsed) && present(profile.safetyDays) ? profile.safetyDays + safetyElapsed : null
  const inv = snapshot?.inverters || {}
  const liveInverters = fresh(inv.sampledAt, snapshot?.serverTime)
  const health = liveInverters && inv.assessed > 0 ? display(inv.healthy * 100 / inv.assessed) + '%' : missing
  const hours = snapshot?.hours || []
  const hourly = key => hours.map(p => metric(String(p.hour).padStart(2, '0') + ':00', Number.isFinite(p[key]) ? p[key] : null))
  const sources = [source('1003', '升压站', 16385, stationNames, snapshot, error),
    ...['一', '二', '三', '四', '五'].map((zone, i) =>
      source(String(1103 + i), '光伏' + zone + '区', 12289, inverterNames, snapshot, error)),
    source('1108', '箱变', 16385, transformerNames, snapshot, error),
    source('1109', '数采', 16385, collectorNames, snapshot, error)]
  // 顶栏按状态合并，悬停及点位窗口仍能核对受影响的通道。
  const issues = new Map()
  for (const { status, label } of sources) {
    if (error || status === '已收数') continue
    if (!issues.has(status)) issues.set(status, [])
    issues.get(status).push(label)
  }
  const status = error || Array.from(issues, ([reason, labels]) =>
    (labels.length === 1 ? labels[0] : labels.length + ' 个通道') + ' · ' + reason).join('　')
  const statusDetail = Array.from(issues, ([reason, labels]) => labels.join('、') + ' · ' + reason).join('\n')
  const benefit = factor => present(energy[0]) ? display(Math.trunc(energy[0]) * factor) : missing
  return {
    sources, status, statusDetail,
    fdData: group('数据一览', periods.map((p, i) => metric(p + '发电量', display(energy[i]), '万kWh'))),
    syData: group('收益', periods.map((p, i) => metric(p + '收益', present(energy[i]) ? display(energy[i] * moneyPerKwh) : missing,
      '万元'))),
    otherData: group('容量', [metric('总装机容量', display(capacity), 'MW'),
      metric('集控接入容量', present(profile.connectedMW) ? display(profile.connectedMW / 10) : missing, '万kW')]),
    envData: group('今日环境数据', [metric('湿度', display(current(16395)), '%'),
      metric('气压', current(16396) != null ? display(current(16396) / 10000, 5) : missing, 'MPa'),
      metric('环境温度', display(current(16391)), '°C'), metric('风速', display(current(16398)), 'm/s'),
      metric('风向', display(current(16399)), '度')]),
    devOpsData: group('运维数据', [metric('安全生产', display(safety), '天'),
      metric('年利用小时', present(energy[3]) && capacity > 0 ? display(energy[3] * 10 / capacity) : missing, '小时'),
      metric('设备完好率', health), metric('今日告警数量', liveInverters ? display(inv.alarmCount) : missing, '次')]),
    socialBenefit: group('社会效益', [metric('CO<sub>2</sub>减排', benefit(0.000997), '万吨'),
      metric('标煤节约', benefit(0.00036), '万吨')]),
    chartList: [trend('光电数据实时监测', '总有功功率', 'MW', hourly('power')), null,
      trend('', '日发电量', '万kWh', hourly('energy'))],
  }
}

const inverterRows = [
  ['电网AB线电压(V)', 1], ['电网BC线电压(V)', 2], ['电网CA线电压(V)', 3],
  ['A相并网电流(A)', 4], ['B相并网电流(A)', 5], ['C相并网电流(A)', 6], ['总功率因数', 7],
  ['电网频率(HZ)', 8], ['总有功功率(kW)', 9], ['总无功功率(kVar)', 10], ['总视在功率(kVA)', 11],
  ['机内空气温度(°C)', 12], ['总发电量(kWh)', 13, 10000], ['日发电量(kWh)', 14, 10000], ['月发电量(kWh)', 17, 10000],
]
export const subarrayName = n => '#' + String(n).padStart(2, '0') + '子阵'
export function inverterReadings(snapshot, subarray = 1) {
  const energy = stationEnergies(snapshot)
  const sub = snapshot?.stations?.['1003']
  const inv = snapshot?.inverters || {}
  const cell = (value, status = '') => ({ value, status })
  const devices = (inv.devices || []).filter(d => Math.ceil(d.number / 10) === subarray)
  const sampledAt = devices[0]?.station ? inv.zones?.[devices[0].station]?.sampledAt : inv.sampledAt
  const online = fresh(sampledAt, snapshot?.serverTime)
  const header = d => {
    const name = '#' + String(1 + (d.number - 1) % 10).padStart(2, '0') + '逆变器'
    const state = !online || d.connected == null ? '缺测' : !d.connected ? '离线' : d.fault == null ? '状态缺测' : d.fault ? '故障' : '正常'
    return cell(state === '正常' ? name : name + ' · ' + state, state === '故障' ? '1' : '')
  }
  const list = devices.length ? [
    [cell(''), ...devices.map(header)],
    ...inverterRows.map(([label, index, scale = 1]) => [cell(label), ...devices.map(d => {
      const value = d.data[index]
      return cell(online && d.connected && Number.isFinite(value) ? display(value * scale) : missing)
    })]),
  ] : []
  const power = (k, scale = 1) => {
    const value = numberAt(sub, k)
    return fresh(sub?.receivedAt, snapshot?.serverTime) && value != null ? display(value * scale) : missing
  }
  const months = (snapshot?.months || []).map(p => {
    const n = periodEnergy(p.energy, p.total, p.month, snapshot.profile || {}, 'month', 7)
    return metric(p.month, n == null ? null : display(n))
  })
  return {
    inverterDataStatistics: group('逆变器数据统计', [metric('累计发电量', display(energy[0]), '万kWh')]),
    inverterData: group('', [metric('当日总发电量', display(energy[1]), '万kWh'), metric('总有功功率', power(16385), 'MW'),
      metric('当月总发电量', display(energy[2]), '万kWh'), metric('总无功功率', power(16386, 1000), 'kVar')]),
    chartList: [trend('累计发电量趋势', '发电量', '万kWh', months)], inverterCurrentData: { list },
  }
}
