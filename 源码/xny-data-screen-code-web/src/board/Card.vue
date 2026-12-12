<template>
  <section class="card">
    <h2 :data-metric="symbol">
      <span>
        <EnergyIcon :name="symbol" class="hd-icon" />
        {{ label }}
      </span>
      <small v-if="unit || $slots.total">
        <slot name="total">{{ unit }}</slot>
      </small>
    </h2>
    <slot />
  </section>
</template>
<script>
import { hdr } from './icons'
export default {
  props: { label: String, unit: String, icon: String },
  computed: {
    symbol() {
      return this.icon || hdr[(this.label || '').split(/[ （]/)[0]] || 'report'
    },
  },
}
</script>
