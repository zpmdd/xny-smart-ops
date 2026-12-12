<template>
  <metric-card class="trend" :label="title || data?.label || '趋势'" icon="trend">
    <template #total>
      <span v-if="hint" class="chip warn">{{ hint }}</span>
      <span v-if="gap" class="chip warn">部分缺测</span>
      <span v-else-if="zero" class="chip">{{ points }} 个采样点均为 0</span>
      <button v-for="(line, i) in lines" :key="i" class="key-line" :aria-pressed="String(!off.includes(i))" @click="toggle(i)">
        <i :style="{ background: colors[i % colors.length] }"></i>
        {{ line.label }} {{ displayUnit(line.unit) }}
      </button>
    </template>
    <div v-show="points" ref="plot" class="plot" role="img" :aria-label="title || data?.label" />
    <div v-if="!points" class="no-values">暂无有效读数</div>
  </metric-card>
</template>
<script>
import { displayUnit } from './format.mjs'
export default {
  props: { data: { type: Object, default: () => ({}) }, title: String, bar: Boolean, hint: String },
  data: () => ({ colors: ['#51d5ff', '#5ee8b2', '#a498ff', '#f7c678'], off: [] }),
  computed: {
    lines() {
      return this.data?.childs?.filter((s) => s?.childs) || []
    },
    labels() {
      const keys = [...new Set(this.lines.flatMap((line) => line.childs.map((p) => p.label)))]
      if (keys.length > 1 && keys.every((k) => /^\d{4}-\d{2}$/.test(k))) {
        const dates = keys.slice().sort(),
          out = []
        for (let m = dates[0]; m <= dates[dates.length - 1] && out.length < 120; ) {
          out.push(m)
          const [y, n] = m.split('-').map(Number)
          m = new Date(Date.UTC(y, n, 1)).toISOString().slice(0, 7)
        }
        if (out.includes(dates[dates.length - 1])) return out
      }
      return keys
    },
    rows() {
      return this.lines.map((line) => {
        const vals = new Map(line.childs.map((p) => [p.label, p.value]))
        return this.labels.map((key) => {
          const v = vals.get(key)
          return v != null && String(v).trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null
        })
      })
    },
    points() {
      return this.rows.flat().filter((n) => n != null).length
    },
    zero() {
      return this.points && this.rows.flat().every((v) => v === 0)
    },
    gap() {
      return this.points && this.rows.some((r) => r.includes(null))
    },
  },
  watch: {
    data() {
      this.$nextTick(this.draw)
    },
  },
  mounted() {
    this.$nextTick(this.draw)
  },
  beforeDestroy() {
    this.plot?.dispose()
    this.plot = null
  },
  methods: {
    displayUnit,
    toggle(i) {
      this.off = this.off.includes(i) ? this.off.filter((v) => v !== i) : this.off.concat(i)
      this.draw()
    },
    draw() {
      if (!this.points || !this.$refs.plot || this._isDestroyed) return
      // The board is scaled as a whole. Do not rebuild identical SVG paths on each poll.
      const { clientWidth, clientHeight } = this.$refs.plot
      const signature = JSON.stringify([
        clientWidth,
        clientHeight,
        this.off,
        this.labels,
        this.rows,
        this.lines.map((line) => [line.label, line.unit]),
        this.bar,
      ])
      if (this.drawn === signature) return
      if (!this.plot) this.plot = this.$echarts.init(this.$refs.plot, null, { renderer: 'svg' })
      else if (this.plot.getWidth() !== clientWidth || this.plot.getHeight() !== clientHeight) this.plot.resize()
      const x = this.labels,
        bar = this.bar
      const axis = { color: '#bdd7ee', fontSize: 16, hideOverlap: true }
      const series = []
      this.lines.forEach((s, i) => {
        if (this.off.includes(i)) return
        const color = this.colors[i % this.colors.length],
          values = this.rows[i]
        const gradient = new this.$echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: color + (bar ? 'ff' : '78') },
          { offset: 1, color: color + (bar ? '40' : '00') },
        ])
        series.push({
          name: [s.label, displayUnit(s.unit)].filter(Boolean).join(' '),
          type: bar ? 'bar' : 'line',
          barMaxWidth: 48,
          connectNulls: false,
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: bar ? gradient : color },
          lineStyle: { color, width: 3, type: i ? 'dashed' : 'solid' },
          areaStyle: bar ? undefined : { color: gradient },
          yAxisIndex: i,
          data: values,
          label: {
            show: x.length === 1,
            position: 'top',
            fontSize: 16,
            color: '#bbeeff',
            formatter: (m) => (m.value == null ? '' : Number(m.value.toFixed(2)).toLocaleString('en-US')),
          },
        })
        if (bar && values.includes(0))
          series.push({
            type: 'scatter',
            symbol: 'rect',
            symbolSize: [14, 3],
            silent: true,
            tooltip: { show: false },
            itemStyle: { color },
            yAxisIndex: i,
            data: values.map((n) => (n === 0 ? 0 : null)),
          })
      })
      this.plot.setOption(
        {
          animation: false,
          tooltip: {
            trigger: 'axis',
            renderMode: 'richText',
            confine: true,
            transitionDuration: 0,
            valueFormatter: (v) => (v == null || v === '-' ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })),
          },
          grid: { containLabel: true, left: 8, right: bar || this.lines.length > 1 ? 22 : 32, top: 22, bottom: 5 },
          xAxis: {
            type: 'category',
            boundaryGap: bar || x.length === 1,
            data: x,
            axisTick: { show: false },
            axisLine: { lineStyle: { color: '#527393' } },
            axisLabel: {
              ...axis,
              margin: 12,
              formatter: (value) =>
                /^\d{4}-\d{2}-\d{2}$/.test(value) && x.every((d) => String(d).slice(0, 4) === value.slice(0, 4)) ? value.slice(5) : value,
            },
          },
          yAxis: this.lines.map((line, i) => ({
            type: 'value',
            axisLabel: axis,
            splitNumber: 3,
            position: i ? 'right' : 'left',
            splitLine: { show: !i, lineStyle: { color: '#40628465', type: 'dashed' } },
          })),
          series,
        },
        true
      )
      this.drawn = signature
    },
  },
}
</script>
