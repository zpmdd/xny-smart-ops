<template>
  <div :class="{ metrics: horizontal }" :style="{ '--cols': items?.length || 1 }">
    <div v-for="(row, i) in items" :key="row.label + i" :class="{ statrow: !horizontal }">
      <component :is="horizontal ? 'p' : 'span'">
        <energy-icon class="mini" :name="row.label || 'power'" />
        {{ cleanLabel(row.label) }}
      </component>
      <metric-value :value="row.value" :digits="digits(row)" :unit="row.unit || ''" :scope="scope" :quiet="quiet" />
    </div>
  </div>
</template>
<script>
import { cleanLabel } from './format.mjs'
export default {
  props: { items: { type: Array, default: () => [] }, horizontal: Boolean, quiet: Boolean, scope: [String, Number] },
  methods: {
    cleanLabel,
    digits(r) {
      if (r.unit === '%' && Number.isInteger(Number(r.value))) return 0
      return /^(台|个|条|天|次|座|把)$/.test(r.unit) || /台数|告警数量|总数量|在线设备|离线设备/.test(r.label) ? 0 : 2
    },
  },
}
</script>
