import Big from 'big.js'
import { chinaDate, stationEnergies } from './stationTelemetry.mjs'

export const projectTypes = ['分布式光伏', '集中式光伏', '储能项目', '充电项目', '风电项目']
const generationTypes = [1, 2, 5]
const paths = { 1: '/fbsgf', 2: '/jzsgf', 3: '/cnxm', 4: '/cdxm', 5: '/fdxm' }
const missing = '—'
const metric = (label, value = missing, unit = '') => ({ label, value, unit })
const group = (label, childs) => ({ label, childs })
const registers = [[110004, 16387, 0], [110003, 16388, 10], [110041, 16389, 7]]
const inWanKwh = new Map([['Wh', 1e-7], ['kWh', 0.0001], ['度', 0.0001], ['MWh', 0.1], ['万kWh', 1]])

export function isWeijiazhuang(project) {
  return Number(project.id) === 7 && Number(project.projectTypeId) === 2
}
export function directoryProject(p) {
  const type = Number(p.projectTypeId)
  const station = isWeijiazhuang(p)
  return { ...p, type, station, path: station ? '/weijiazhuang' : paths[type] }
}
export function titleText({ label, unit, value }) {
  return label + (unit ? '（' + unit + '）' : '') + (value == null ? '' : '：' + value)
}

function amount(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}
const format = (value, digits = 4) => value == null ? missing : Number(new Big(value).round(digits, 1).toString())
const measure = (value = null, date = '') => ({ value, partial: value == null, oldest: date, newest: date })
function combine(parts) {
  const available = parts.filter(p => p.value != null)
  const dates = available.flatMap(p => [p.oldest, p.newest]).filter(Boolean).sort()
  return { value: available.length ? available.reduce((total, p) => total.plus(p.value), new Big(0)) : null,
    partial: parts.some(p => p.partial), oldest: dates[0], newest: dates[dates.length - 1] }
}
function scale(part, factor) {
  return part.value == null || factor == null ? measure() : { ...part, value: new Big(part.value).times(factor) }
}
function byKey(items, key) {
  const groups = new Map()
  for (const item of items) {
    const id = key(item)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(item)
  }
  return groups
}

// Multiple mappings of one physical register must never multiply its reading.
function meterSum(rows, expected, day, period, physicalKey, unit) {
  const byRegister = byKey(rows, physicalKey)
  const parts = []
  for (const candidates of byRegister.values()) {
    const newest = candidates.reduce((at, r) => String(r.sampledAt || '') > at ? r.sampledAt : at, '')
    const date = newest.slice(0, 10)
    const values = new Set(candidates.filter(r => r.sampledAt === newest).map(r => {
      const n = amount(r.reading)
      const factor = inWanKwh.get(unit || r.unit)
      return n != null && factor != null ? new Big(n).times(factor).toString() : null
    }))
    const valid = date && date <= day && date.slice(0, period) === day.slice(0, period) && values.size === 1
    parts.push(measure(valid ? [...values][0] : null, date))
  }
  const result = combine(parts)
  result.partial = result.partial || !rows.length || new Set(rows.map(r => String(r.deviceId))).size < expected
  return result
}

function generation(project, rows, profile, snapshot, day, conflicts) {
  const station = profile.stationDeviceId != null
  const cloud = rows.filter(r => Number(r.source) === 1 && r.cloudMeter != null)
  const connected = Boolean(profile.telemetryKey || station || cloud.length || rows.some(r => Number(r.source) === 3))
  const businessDay = profile.telemetryKey ? chinaDate(snapshot?.serverTime) : day
  let energy
  if (profile.telemetryKey) {
    energy = stationEnergies(snapshot, profile.telemetryStation, businessDay).slice(0, 3).map(value => measure(value))
  } else if (station) {
    const own = rows.filter(r => Number(r.source) === 3 && Number(r.stationSection) === 5 &&
      String(r.deviceId) === String(profile.stationDeviceId))
    energy = registers.map(([param, point, period]) => meterSum(own.filter(r =>
      Number(r.paramId) === param && Number(r.pointAddress) === point), 1, day, period, r => r.deviceId, profile.stationUnit))
  } else {
    const expected = new Set(cloud.map(r => String(r.deviceId))).size
    energy = registers.map(([param, , period]) => meterSum(cloud.filter(r => Number(r.paramId) === param &&
      !conflicts.has(cloudKey(r))), expected, day, period, r => String(r.cloudMeter)))
  }
  const capacity = amount(profile.capacityMW) ?? amount(snapshot?.profile?.capacityMW)
  return { project, connected, businessDay, total: energy[0], day: energy[1], month: energy[2],
    capacity: measure(capacity), revenue: scale(energy[0], amount(profile.tariff)) }
}
const cloudKey = row => row.paramId + '/' + row.cloudMeter

function unavailableValue(field, known, sites, inputs) {
  if (!known) return missing
  if (!sites.length) return '无项目'
  if (field === 'capacity') return '待核实'
  if (field === 'revenue') return inputs.some(p => p.total.value != null) ? '缺电价' : '缺发电量'
  return inputs.length ? '缺测' : '未接入'
}

function typeCard(label, unit, plants, field, known, digits) {
  const eligible = p => p.connected || (field === 'capacity' && p.capacity.value != null)
  const rows = generationTypes.map(t => {
    const sites = plants.filter(p => p.project.type === t)
    const inputs = sites.filter(eligible)
    const values = inputs.map(p => p[field])
    const total = combine(values)
    const value = total.value == null ? unavailableValue(field, known, sites, inputs) : format(total.value, digits)
    return { total, item: metric(projectTypes[t - 1], value) }
  })
  const total = combine(rows.map(r => r.total))
  return { label: label + (total.partial && total.value != null ? '（部分）' : ''), unit,
    value: format(total.value, digits), childs: rows.map(r => r.item) }
}

function flowData(projects, meters, profiles, day) {
  const fields = [[3, 5, 120037, '储能充电'], [3, 5, 120038, '储能放电'], [4, 2, 120037, '充电桩充电']]
  const items = []
  for (const [type, source, param, name] of fields) {
    const sites = projects.filter(p => p.type === type)
    if (!sites.length) continue
    const totals = sites.map(p => {
      const device = profiles[p.id]?.flowDeviceId
      const rows = (meters.get(String(p.id)) || []).filter(r => Number(r.source) === source && Number(r.paramId) === param &&
        (device == null || String(r.deviceId) === String(device)))
      // Some providers repeat a station counter on individual connectors. Require the station meter when ambiguous.
      const identified = rows.every(r => r.cloudMeter != null)
      if (device == null && !identified && new Set(rows.map(r => String(r.deviceId))).size > 1) return measure()
      return meterSum(rows, 1, day, 0, r => String(r.cloudMeter ?? r.deviceId))
    })
    const result = combine(totals)
    let label = name
    if (result.partial && result.value != null) label += '（部分）'
    if (result.oldest && result.oldest < day) {
      label += result.oldest === result.newest ? '（' + result.oldest + '）' : '（含历史抄表）'
    }
    items.push(metric(label, format(result.value)))
  }
  return group('储充累计电量（万kWh）', items)
}

export function dashboard(data, snapshots = {}, message = '') {
  const known = Array.isArray(data?.projects)
  const projects = [...new Map((data?.projects || []).map(p => [String(p.id), directoryProject(p)])).values()]
  const ids = new Set(projects.map(p => String(p.id)))
  const profiles = data?.profiles || {}
  const day = (data?.asOf || '').slice(0, 10)
  const scopedRows = (data?.meters || []).filter(r => ids.has(String(r.projectId)))
  const meters = byKey(scopedRows, r => String(r.projectId))
  const producers = projects.filter(p => generationTypes.includes(p.type))
  const producingIds = new Set(producers.map(p => String(p.id)))
  const cloudRows = scopedRows.filter(r => producingIds.has(String(r.projectId)) && Number(r.source) === 1 && r.cloudMeter != null &&
    !profiles[r.projectId]?.stationDeviceId && !profiles[r.projectId]?.telemetryKey)
  const conflicts = new Set([...byKey(cloudRows, cloudKey)].filter(([, rows]) =>
    new Set(rows.map(r => String(r.projectId))).size > 1).map(([key]) => key))
  const plants = producers.map(p => generation(p, meters.get(String(p.id)) || [], profiles[p.id] || {}, snapshots?.[p.id], day, conflicts))
  const connected = plants.filter(p => p.connected)
  const total = combine(connected.map(p => p.total))
  // Sources can cross midnight at different times. Sum counters for one reporting period.
  const reportDay = connected.reduce((latest, p) => p.businessDay > latest ? p.businessDay : latest, '')
  const daily = combine(connected.map(p => p.businessDay === reportDay ? p.day : measure()))
  const monthly = combine(connected.map(p => p.businessDay.slice(0, 7) === reportDay.slice(0, 7) ? p.month : measure()))
  const partial = m => m.partial && m.value != null ? '（部分）' : ''
  const registry = new Map((data?.devices || []).map(d => [String(d.projectId), amount(d.devices)]))
  const inventory = projects.map(p => {
    const registered = registry.get(String(p.id))
    if (registered > 0 || !profiles[p.id]?.telemetryKey) return measure(registered || 0)
    return measure(amount(snapshots?.[p.id]?.inverters?.registered))
  })
  const devices = combine(inventory)
  const station = projects.find(p => p.station)
  if (station) {
    const donor = projects.find(p => Number(p.id) === 2 && p.type === 2 && p.headName && p.contactInfo) || snapshots?.[station.id]?.profile
    if (donor?.headName && donor.contactInfo) Object.assign(station, { headName: donor.headName, contactInfo: donor.contactInfo })
  }
  const counts = projects.map(p => p.type)
  return {
    projects, overviewStatus: message || (known && !projects.length ? '当前账号在此范围内没有项目' : ''),
    totalItems: { label: '项目总数', value: known ? projects.length : missing,
      childs: projectTypes.map((label, i) => metric(label, known ? counts.filter(t => t === i + 1).length : missing)) },
    grossGeneration: typeCard('累计发电量', '万kWh', plants, 'total', known, 4),
    grossCapacity: typeCard('装机容量', 'MW', plants, 'capacity', known, 5),
    totalRevenue: typeCard('估算发电收益', '万元', plants, 'revenue', known, 2),
    totalAccess: { ...group('发电量统计', [metric('日发电量' + partial(daily), format(daily.value)),
      metric('月发电量' + partial(monthly), format(monthly.value))]), unit: '万kWh' },
    devOpsData: group('设备档案' + partial(devices), [metric('登记设备', known ? (projects.length ? format(devices.value, 0) : 0) : missing, '台'),
      metric('已登记设备的项目', known ? inventory.filter(p => p.value > 0).length : missing, '个')]),
    runStatus: { ...group('集中式光伏累计发电量', plants.filter(p => p.project.type === 2)
      .map(p => metric(p.project.projectName, format(p.total.value, 4)))), unit: '万kWh' },
    socialBenefit: group('社会效益' + partial(total), [metric('CO₂减排', format(scale(total, 0.000997).value, 2), '万吨'),
      metric('标煤节约', format(scale(total, 0.00036).value, 2), '万吨')]),
    flows: flowData(projects, meters, profiles, day),
  }
}
