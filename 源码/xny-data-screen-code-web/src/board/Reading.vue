<template>
  <span class="num" :class="{ missing: !view.valid }" :title="view.title" :aria-label="view.title">
    <span class="reading" :class="{ shown: delta, falling: delta && delta.down }">
      <span class="amount" :key="view.text + view.fraction">{{ view.text }}<span v-if="view.fraction" class="fraction">{{ view.fraction }}</span></span>
      <span v-if="delta && !quiet" class="delta-tag live-delta" aria-hidden="true">{{ delta.text }}</span>
    </span>
    <small v-if="view.unit">{{ view.unit }}</small>
  </span>
</template>
<script>
import { reading, change } from './format.mjs'
export default {
  props: {
    value: {},
    unit: { type: String, default: '' },
    digits: { type: Number, default: 2 },
    compact: Boolean,
    quiet: Boolean,
    scope: [String, Number],
  },
  data: () => ({ delta: null }),
  computed: {
    view() {
      return {
        ...reading(this.value, this.unit, this.digits, this.compact),
        scope: this.scope,
        period: Math.floor((Date.now() + 28800000) / 86400000),
      }
    },
  },
  watch: {
    view(next, prev) {
      const diff = change(next, prev)
      if (
        !diff &&
        prev.valid &&
        next.valid &&
        next.scope === prev.scope &&
        next.unit === prev.unit &&
        prev.period === next.period &&
        next.tiny === prev.tiny
      )
        return
      clearTimeout(this.expiry)
      this.delta = next.scope === prev.scope && prev.period === next.period && !document.hidden ? diff : null
      if (this.delta)
        this.expiry = setTimeout(() => {
          this.delta = null
        }, 2300)
    },
  },
  beforeDestroy() {
    clearTimeout(this.expiry)
  },
}
</script>
