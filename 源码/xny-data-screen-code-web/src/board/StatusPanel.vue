<template>
  <metric-card v-if="kind === 'weather'" label="今日环境数据">
    <div class="env">
      <div v-for="(item, i) in rows" :key="item.label">
        <p>
          <energy-icon :name="['humidity', 'pressure', 'temperature', 'breeze', 'direction'][i]" />
          {{ cleanLabel(item.label) }}
          <small v-if="suspect(item)" class="warn">单位待核</small>
        </p>
        <metric-value :value="item.value" :digits="/气压/.test(item.label) && Math.abs(item.value) < 1 ? 4 : 1" :unit="item.unit || ''" />
      </div>
    </div>
  </metric-card>
  <metric-card v-else-if="kind === 'benefit'" :label="group?.label || '社会效益'" icon="benefit">
    <div class="benefit pair">
      <div v-for="(item, i) in rows" :key="i">
        <span class="emblem" :class="i ? 'emblem-coal' : 'emblem-carbon'"><energy-icon :name="i ? 'coal' : 'carbon'" /></span>
        <p>{{ cleanLabel(item.label) }}</p>
        <metric-value :value="item.value" :unit="item.unit || ''" />
      </div>
    </div>
  </metric-card>
  <metric-card v-else class="ops" :label="group?.label || '运维数据'" icon="ops"><metric-rows :items="rows" class="oprows" /></metric-card>
</template>
<script>
import { cleanLabel } from './format.mjs'
export default {
  props: { kind: String, group: { type: Object, default: () => ({}) } },
  computed: {
    rows() {
      return this.group?.childs || []
    },
  },
  methods: {
    cleanLabel,
    suspect(r) {
      return /气压/.test(r.label) && /mpa/i.test(r.unit) && Number(r.value) > 1
    },
  },
}
</script>
