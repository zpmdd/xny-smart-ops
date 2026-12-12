import assert from 'node:assert/strict'
import { dashboard, isWeijiazhuang } from '../src/data/overview.mjs'
import { stationReadings, inverterReadings } from '../src/data/stationTelemetry.mjs'

const date = '2026-11-25'
const at = date + 'T11:00:00Z'
const source = {
  serverTime: at, stations: {
    '1003': { receivedAt: at, data: { 16385: 0, 16387: 12.75, 16388: 0.051 } },
    '1103': { receivedAt: date + 'T10:00:00Z', data: { 12289: 738.8 } },
  }, power: [{ at, value: null }], energy: [{ day: date, value: 0.051 }],
}
const asOf = date + 'T19:00:00'
const project = (id, type, province = '610000') => ({ id, projectTypeId: type, projectName: '项目' + id, provinceCode: province })
const projects = [project(11, 1), project(2, 2), project(55, 5), project(7, 2), project(31, 3), project(41, 4)]
const devices = [{ projectId: 11, devices: 3 }, { projectId: 2, devices: 40 }, { projectId: 55, devices: 1 }]
const profiles = { 11: { capacityMW: 0.5, tariff: 0.6 }, 2: { stationDeviceId: 12, stationUnit: '万kWh', capacityMW: 10, tariff: 0.3 },
  7: { telemetryKey: 'test-feed', telemetryStation: '1003', tariff: 0.3 } }
const cloud = (deviceId, paramId, reading, projectId = 11, unit = 'kWh') => ({
  projectId, deviceId, paramId, source: 1, cloudMeter: deviceId * 1000000 + paramId, unit, sampledAt: date + ' 18:00:00', reading,
})
const station = (paramId, pointAddress, reading, deviceId = 12) => ({
  projectId: 2, deviceId, source: '3', stationSection: 5, pointAddress, paramId, unit: 'kWh', reading, sampledAt: date,
})
const meters = [cloud(1, 110004, 15000), cloud(2, 110004, 5000), cloud(1, 110003, '0'), cloud(2, 110003, 0),
  cloud(1, 110041, 100), cloud(2, 110041, null), station(110004, 16387, 71.25), station(110003, 16388, 0.6),
  station(110041, 16389, 2.2), station(110004, 16387, 99, 13), cloud(50, 110004, 99, 2),
  { ...cloud(5, 110004, 97, 55), source: 4 }, { ...cloud(1, 110004, 15000), projectId: 41 },
  { projectId: 31, deviceId: 8, paramId: 120037, source: 5, unit: 'kWh', reading: 15000, sampledAt: '2025-01-01' },
  { projectId: 31, deviceId: 8, paramId: 120038, source: 5, unit: 'kWh', reading: 14000, sampledAt: '2025-01-01' },
  { projectId: 41, deviceId: 9, paramId: 120037, source: 2, unit: 'kWh', reading: 72000, sampledAt: date }]
const inputs = { projects, devices, meters, profiles, asOf }
const sources = { 7: { ...source, inverters: { registered: 12 }, profile: { capacityMW: 20 } } }
const stats = dashboard(inputs, sources)
assert.equal(stats.totalItems.value, 6)
assert.deepEqual(stats.totalItems.childs.map(p => p.value), [1, 2, 1, 1, 1])
assert.equal(stats.overviewStatus, '')
assert.equal(dashboard(null, null, '请登录后查看').overviewStatus, '请登录后查看')
assert.equal(stats.grossGeneration.value, 86)
assert.deepEqual(stats.grossGeneration.childs.map(p => p.value), [2, 84, '未接入'])
assert.deepEqual(stats.totalAccess.childs.map(p => p.value), [0.651, 2.21])
assert.deepEqual(stats.runStatus.childs.map(p => p.value), [71.25, 12.75])
assert.deepEqual(stats.devOpsData.childs.map(p => p.value), [56, 4])
assert.equal(stats.totalRevenue.value, 26.4)
assert.equal(stats.grossCapacity.value, 30.5)
const windOnly = { ...inputs, projects: [projects[2]] }
const wind = data => [data.grossGeneration, data.grossCapacity, data.totalRevenue].map(card => card.childs[2].value)
assert.deepEqual(wind(dashboard(windOnly)), ['未接入', '待核实', '缺发电量'])
assert.deepEqual(wind(dashboard({ ...windOnly, profiles: { 55: { capacityMW: 2.5 } } })), ['未接入', 2.5, '缺发电量'])
const windMeters = { ...windOnly, meters: [cloud(5, 110004, 0, 55)] }
assert.deepEqual(wind(dashboard(windMeters)), [0, '待核实', '缺电价'])
assert.deepEqual(wind(dashboard({ ...windMeters, profiles: { 55: { capacityMW: 3, tariff: 0.4 } } })), [0, 3, 0])
assert.deepEqual(wind(dashboard({ ...inputs, projects: [] })), ['无项目', '无项目', '无项目'])
assert.deepEqual(wind(dashboard(null)), ['—', '—', '—'])
assert.deepEqual(stats.socialBenefit.childs.map(p => p.value), [0.09, 0.03])
assert.deepEqual(stats.flows.childs.map(p => p.value), [1.5, 1.4, 7.2])
assert.ok(stats.flows.childs[0].label.includes('2025-01-01'))
assert.equal(isWeijiazhuang({ id: 7, projectTypeId: 1 }), false)
assert.equal(dashboard(null).totalItems.value, '—')
assert.equal(dashboard({ ...inputs, projects: [] }, sources).totalItems.value, 0)
assert.equal(dashboard({ ...inputs, projects: [] }, sources).runStatus.childs.length, 0)
assert.equal(dashboard({ ...inputs, projects: [projects[1]] }, sources).grossGeneration.value, 71.25)
assert.equal(dashboard({ ...inputs, projects: [projects[0]], meters: meters.map(r => ({ ...r, source: 4 })) }).grossGeneration.value, '—')
assert.equal(dashboard({ ...inputs, asOf: '2026-11-26T00:01' }, sources).totalAccess.childs[0].value, '—')
assert.equal(dashboard({ ...inputs, projects: [projects[0]], meters: meters.map(r => ({ ...r, unit: 'unknown' })) }).grossGeneration.value, '—')
assert.equal(dashboard(inputs, {}).grossGeneration.value, 73.25)
assert.ok(dashboard(inputs, {}).grossGeneration.label.includes('部分'))
assert.ok(stats.totalAccess.childs[1].label.includes('部分'))
assert.equal(dashboard({ ...inputs, devices: [...devices, { projectId: 7, devices: 12 }] }, sources).devOpsData.childs[0].value, 56)
const moreSites = [...projects, project(81, 1, '620000'), project(82, 5), project(83, 5)]
const moreMeters = [...meters, cloud(15, 110004, 100, 81, 'MWh'), cloud(16, 110004, 1.5, 82, '万kWh'),
  cloud(17, 110004, 2, 83, '万kWh'), { ...meters[0], deviceId: 100 }, { ...meters[0] }]
const all = { ...inputs, projects: [...moreSites, moreSites[0]], meters: moreMeters }
assert.deepEqual(dashboard(all, sources).grossGeneration.childs.map(p => p.value), [12, 84, 3.5])
assert.equal(dashboard(all, sources).totalItems.value, 9)
assert.equal(dashboard({ ...all, projects: moreSites.filter(p => p.provinceCode === '610000') }, sources).grossGeneration.value, 89.5)
assert.equal(dashboard({ ...inputs, projects: [moreSites[6]], meters: moreMeters }, sources).grossGeneration.value, 10)
const sharedRegister = { ...cloud(18, 110004, 15000, 81), cloudMeter: meters[0].cloudMeter }
const conflict = dashboard({ ...all, meters: [...moreMeters, sharedRegister] }, sources)
assert.equal(conflict.grossGeneration.childs[0].value, 10.5)
assert.ok(conflict.grossGeneration.label.includes('部分'))
assert.equal(dashboard({ ...inputs, projects: [projects[0]] }).totalAccess.childs[0].value, 0)
const ambiguous = { ...meters[meters.length - 1], deviceId: 10 }
assert.equal(dashboard({ ...inputs, meters: [...meters, ambiguous] }).flows.childs[2].value, '—')
assert.equal(dashboard({ ...inputs, meters: [...meters, ambiguous], profiles: { ...profiles, 41: { flowDeviceId: 9 } } }).flows.childs[2].value, 7.2)

// Add full-precision station amounts before rounding the regional monetary display.
const cents = { ...inputs, projects: [projects[0], projects[1]], meters: [
  cloud(1, 110004, 502500), station(110004, 16387, 74)],
  profiles: { 11: { tariff: 0.3 }, 2: { ...profiles[2], tariff: 0.3 } } }
assert.equal(dashboard(cents).totalRevenue.value, 37.28)

const profile = { asOf: '2026-11-19', generation: 10, month: 3, year: 8, capacityMW: 100, connectedMW: 100,
  safetyDays: 329, headName: '测试负责人', contactInfo: '测试电话' }
const sample = { ...source, profile,
  hours: [{ hour: 0, power: 0, energy: 0 }, { hour: 1, power: null }, { hour: 2, power: 18, energy: 0.051 }],
  months: [{ month: '2026-11', energy: 0.051, total: 12.75 }],
  inverters: { sampledAt: at, registered: 90, online: 80, assessed: 80, healthy: 79, alarmCount: 0,
    devices: [{ number: 1, connected: 1, fault: 0, data: { 1: 0, 13: 42.125 } }, { number: 11, connected: 0, data: { 0: 42 } }] },
}
const view = stationReadings(sample)
assert.deepEqual(view.fdData.childs.map(x => x.value), [12.75, 0.05, 5.75, 10.75])
assert.deepEqual(view.syData.childs.map(x => x.value), [4.52, 0.02, 2.04, 3.81])
assert.deepEqual(view.otherData.childs.map(x => x.value), [100, 10])
assert.deepEqual(view.devOpsData.childs.map(x => x.value), [335, 1.08, '98.75%', 0])
assert.deepEqual(view.devOpsData.childs.slice(2), [
  { label: '设备完好率', value: '98.75%', unit: '' },
  { label: '今日告警数量', value: 0, unit: '次' },
])
assert.deepEqual(view.chartList[0].childs[0].childs.map(p => p.value), [0, null, 18])
assert.deepEqual(view.chartList[2].childs[0].childs.map(p => p.value), [0, null, 0.051])
assert.equal(view.chartList[2].label, '')
assert.equal(view.sources[1].points[0].value, 738.8)
assert.equal(view.sources[0].at, '11-25 19:00:00')
assert.equal(view.sources[1].status, '最近十分钟未更新')
assert.equal(view.status, '光伏一区 · 最近十分钟未更新　6 个通道 · 等待收数')
const allChannels = Object.fromEntries(view.sources.map(({ id }) => [id, { receivedAt: at }]))
const readingAt = serverTime => stationReadings({ stations: allChannels, serverTime })
assert.equal(readingAt(date + 'T11:10:00Z').status, '')
const late = readingAt(date + 'T11:10:01Z')
assert.equal(late.status, '8 个通道 · 最近十分钟未更新')
assert.equal(late.statusDetail, '升压站、光伏一区、光伏二区、光伏三区、光伏四区、光伏五区、箱变、数采 · 最近十分钟未更新')
assert.ok(late.sources.every(s => s.at === '11-25 19:00:00' && s.status === '最近十分钟未更新'))
const denied = stationReadings(null, '暂无场站查看权限')
assert.equal(denied.sources[0].points[0].value, '—')
for (const k of ['fdData', 'syData', 'otherData', 'devOpsData', 'socialBenefit']) assert.ok(denied[k].childs.every(p => p.value === '—'))
const stale = stationReadings({ ...sample, serverTime: '2026-11-26T00:01:00+08:00' })
assert.equal(stale.fdData.childs[1].value, '—')
assert.equal(stale.devOpsData.childs[3].value, '—')
const reset = stationReadings({ ...sample, stations: { '1003': { receivedAt: at, data: { 16387: 1, 16388: 0 } } } })
assert.deepEqual(reset.fdData.childs.map(x => x.value), [1, 0, '—', '—'])
const jan = '2027-01-01T00:05:00+08:00'
const rollover = stationReadings({ ...sample, serverTime: jan, stations: { '1003': { receivedAt: jan, data: { 16387: 14, 16388: 0, 16389: 0, 16390: 0 } } } })
assert.deepEqual(rollover.fdData.childs.map(x => x.value), [14, 0, 0, 0])
const crossYear = { serverTime: '2026-12-31T16:01:00Z', stations: {
  '1003': { receivedAt: '2027-01-01T00:00:35+08:00', data: { 16387: 75, 16388: 2, 16389: 3, 16390: 4 } },
} }
const portalBefore = '2026-12-31T23:54:00'
const stationOnly = { ...inputs, projects: [project(7, 2)], profiles: { 7: { ...profiles[7], tariff: 1 } } }
const overviewValues = state => [state.grossGeneration.value, ...state.totalAccess.childs.map(p => p.value), state.totalRevenue.value]
for (const portalTime of [portalBefore, jan, '2027-01-02T00:01:00']) {
  assert.deepEqual(overviewValues(dashboard({ ...stationOnly, asOf: portalTime }, { 7: crossYear })), [75, 2, 3, 75])
}
assert.deepEqual(stationReadings(crossYear).fdData.childs.map(p => p.value), [75, 2, 3, 4])
const evaluated = serverTime => overviewValues(dashboard({ ...stationOnly, asOf: jan }, { 7: { ...crossYear, serverTime } }))
assert.deepEqual(evaluated('2027-02-01T00:01:00+08:00'), [75, '—', '—', 75])
for (const clock of [null, 'invalid', portalBefore + '+08:00']) assert.deepEqual(evaluated(clock), ['—', '—', '—', '—'])
const mixed = { ...stationOnly, asOf: portalBefore, projects: [project(7, 2), project(11, 1, '620000')],
  profiles: { ...stationOnly.profiles, 11: { tariff: 1 } },
  meters: [110004, 110003, 110041].map(param => ({ ...cloud(1, param, 10000), sampledAt: portalBefore })) }
const mixedStats = dashboard(mixed, { 7: crossYear })
assert.deepEqual(overviewValues(mixedStats), [76, 2, 3, 76])
assert.ok(mixedStats.totalAccess.childs.every(p => p.label.includes('部分')))
assert.deepEqual(overviewValues(dashboard({ ...mixed, projects: [project(11, 1)] }, { 7: crossYear })), [1, 1, 1, 1])
const nextDay = dashboard({ ...mixed, asOf: '2027-01-02T00:01:00',
  meters: mixed.meters.map(r => ({ ...r, sampledAt: '2027-01-02 00:00:30' })) }, { 7: crossYear })
assert.deepEqual(overviewValues(nextDay), [76, 1, 4, 76])
assert.ok(nextDay.totalAccess.childs[0].label.includes('部分'))
assert.ok(!nextDay.totalAccess.childs[1].label.includes('部分'))
const authorizedOnly = dashboard({ ...inputs, projects: [projects[3]] }, { 7: sample })
assert.deepEqual([authorizedOnly.projects[0].headName, authorizedOnly.projects[0].contactInfo], ['测试负责人', '测试电话'])
assert.equal(dashboard({ ...inputs, projects: [{ ...projects[1], headName: '新负责人', contactInfo: '新电话' }, projects[3]] }, { 7: sample }).projects[1].contactInfo, '新电话')
assert.ok(!dashboard({ ...inputs, projects: [] }, { 7: sample }).projects.length)
const inverter = inverterReadings(sample, 1)
assert.equal(inverter.inverterCurrentData.list[1][1].value, 0)
assert.equal(inverterReadings(sample, 2).inverterCurrentData.list[0][1].value, '#01逆变器 · 离线')
assert.equal(inverterReadings(sample, 2).inverterCurrentData.list[2][1].value, '—')
assert.equal(inverter.inverterCurrentData.list[13][1].value, 421250)
assert.equal(inverter.chartList[0].childs[0].childs[0].value, 5.75)
console.log('PASS regional and national scope, multiple projects, source precedence, register deduplication, units, flows, partial and stale readings, station drill-down and rollover.')
