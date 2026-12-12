<template>
  <div class="pvCols">
    <div>周期</div>
    <div>
      <energy-icon name="generation" />
      发电量
      <small>{{ unit(energy) }}</small>
    </div>
    <div>
      <energy-icon name="revenue" />
      收益
      <small>{{ unit(income) }}</small>
    </div>
    <template v-for="(row, i) in rows">
      <p :key="'label' + i">{{ row.label }}</p>
      <div :key="'e' + i"><metric-value :class="{ cyan: !i }" :value="row.e.value" :unit="unit(energy) ? '' : row.e.unit" /></div>
      <div :key="'r' + i"><metric-value :class="{ warn: !i }" :value="row.r.value" :unit="unit(income) ? '' : row.r.unit" /></div>
    </template>
  </div>
</template>
<script>
const period = (label) =>
  /累计|总发|总收/.test(label)
    ? '累计'
    : /今日|当日|日发|日收/.test(label)
    ? '今日'
    : /月/.test(label)
    ? '本月'
    : /年/.test(label)
    ? '本年'
    : null
export default {
  props: { energy: { type: Array, default: () => [] }, income: { type: Array, default: () => [] } },
  computed: {
    rows() {
      const groups = new Map()
      for (const [items, kind] of [
        [this.energy, 'e'],
        [this.income, 'r'],
      ]) {
        items?.forEach((v, i) => {
          const key = period(v.label) || String(i + 1)
          if (!groups.has(key)) groups.set(key, { label: key, e: {}, r: {} })
          groups.get(key)[kind] = v
        })
      }
      const order = ['累计', '今日', '本月', '本年']
      return [...groups.values()].sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label))
    },
  },
  methods: {
    unit(list) {
      return list?.length && list.every((r) => r.unit === list[0].unit) ? list[0].unit : ''
    },
  },
}
</script>
