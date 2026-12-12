import assert from 'node:assert/strict'
import { indexGrantedMenus } from '../src/store/modules/menuIndex.mjs'
import { reading, change, cleanLabel, locate, projectRoute } from '../src/board/format.mjs'

const fmt = (...args) => {
  const view = reading(...args)
  return view.text + (view.fraction || '') + view.unit
}
assert.equal(fmt('12345.67501', '万元'), '12,345.68万元')
assert.equal(fmt(0, '万kWh'), '0.00万kWh')
assert.equal(fmt('0.0061', '万kWh', 2, true), '61kWh')
assert.equal(fmt('-.00001', 'MW'), '> −0.01MW')
assert.equal(fmt('0.000023', 'MW'), '< 0.01MW')
assert.equal(fmt('0.10263', 'MPa', 4), '0.1026MPa')
assert.equal(fmt('12.4111%', '%'), '12.41%')
assert.equal(fmt('12,300.558 kWh', 'kWh'), '12,300.56kWh')
assert.equal(fmt('+12.31', '℃', 1), '12.3℃')
assert.equal(fmt('14', '台', 0), '14台')
assert.equal(fmt('离线', 'MW'), '离线')
assert.equal(fmt('未接入', 'MW'), '未接入')
assert.equal(fmt(null, 'MW'), '—')
assert.equal(fmt('', 'MW'), '—')
assert.equal(fmt('1,2'), '1,2')
assert.equal(reading(1.2355, 'kW').title, '1.2355 kW')
assert.equal(cleanLabel('CO<sub>2</sub>减排'), 'CO₂减排')
assert.equal(cleanLabel('CO₂减排'), 'CO₂减排')
assert.deepEqual(change(reading(0.31), reading(0.3)), { down: false, text: '+0.01' })
assert.deepEqual(change(reading('4%'), reading('5%')), { down: true, text: '−1.00 个百分点' })
assert.equal(change(reading('1.5555'), reading(1.56)), null)
assert.equal(change(reading(1), reading(0.0001)), null)
assert.equal(change(reading(1, 'MW'), reading(20, 'kW')), null)
assert.equal(change(reading(1), reading(null)), null)
assert.equal(change(reading(1)), null)
assert.equal(projectRoute({ station: true, path: '/weijiazhuang' }), '/weijiazhuang')
assert.equal(projectRoute({ id: 3, path: '/cnxm', projectName: '园区' }).query.id, 3)
assert.equal(projectRoute({ id: 4, path: '/cdxm', projectName: '园区' }).path, '/cdxm')
const bounds = { left: 42, top: 155, right: 1320, bottom: 915 }
for (const [x, y] of [
  [350, 250],
  [345, 430],
  [324, 623],
  [1046, 290],
  [1045, 487],
  [1056, 690],
]) {
  for (const kind of ['model', 'label', 'pin']) {
    const w = kind === 'label' ? 115 : kind === 'model' ? 78 : 12
    const rect = { left: x - w, right: x + w, top: y - w * 0.6, bottom: y + w * 0.6 }
    const { style, side } = locate({ x, y, kind, rect, bounds, width: 414, height: 382 })
    const l = parseFloat(style.left),
      t = parseFloat(style.top)
    assert(l >= bounds.left && t >= bounds.top && l + 414 <= bounds.right && t + 382 <= bounds.bottom)
    assert(l >= rect.right || l + 414 <= rect.left || t >= rect.bottom || t + 382 <= rect.top, side)
  }
}
assert.equal(fmt('53.22', 'kVar'), '53.22kvar')
assert.equal(fmt('37.63', 'kw'), '37.63kW')
assert.deepEqual(indexGrantedMenus([]), { roles: [], menuIds: [] })
const tree = [
  {
    id: 'a',
    permsFlag: 'read',
    children: [
      { id: '10300', permsFlag: 'storage' },
      { id: 10400, permsFlag: 'charge' },
    ],
  },
]
assert.deepEqual(indexGrantedMenus(tree), { roles: ['read', 'storage', 'charge'], menuIds: ['a', '10300', '10400'] })
assert(!indexGrantedMenus([{ permsFlag: '10300' }]).menuIds.includes('10300'))
console.log('大屏精度、增减、缺测、资料定位和路由测试通过')
