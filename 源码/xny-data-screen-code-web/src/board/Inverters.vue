<template>
  <screen-board :page="distributed ? '10' : weijiazhuang ? '04' : '07'" :project="project">
    <p v-if="message" class="notice" role="status" :title="statusDetail || message">{{ message }}</p>
    <main class="stage inv">
      <div class="inv-top">
        <metric-card label="逆变器数据统计">
          <div class="inv-head">
            <div>
              <template v-for="(m, i) in totals">
                <p :key="i">
                  <energy-icon name="generation" />
                  {{ m.label }}
                </p>
                <metric-value class="cyan" :key="'t' + i" :value="m.value" :unit="m.unit" :scope="group" />
              </template>
            </div>
            <metric-rows :items="others.filter((m) => /电量/.test(m.label))" :scope="group" />
            <metric-rows :items="others.filter((m) => !/电量/.test(m.label))" :scope="group" />
          </div>
        </metric-card>
        <metric-trend :data="data.chartList?.[0]" title="累计发电量趋势" bar />
      </div>
      <metric-card label="逆变器实时数据" class="matrix" :class="{ 'wide-matrix': headers.length > 10 }">
        <template #total>
          <span class="warn" v-if="offline">{{ offline }} 台离线</span>
          <button v-if="!distributed" type="button" class="btn" ref="picker" @click="choosing = true" aria-label="选择子阵">
            <energy-icon name="layers" />
            选择子阵&emsp;{{ group || '—' }}&emsp;⌄
          </button>
          <button v-if="weijiazhuang" type="button" class="btn" ref="pointButton" @click="pointsOpen = true">
            <energy-icon name="scan" />
            查看现场点位
          </button>
        </template>
        <div
          v-if="matrix.length"
          class="table-scroll"
          ref="table"
          tabindex="0"
          @pointerenter="paused = true"
          @pointerleave="paused = false"
          @focus="focused = true"
          @blur="focused = false"
          @wheel.passive="scroll = false"
          @touchstart.passive="scroll = false"
          :aria-label="'逆变器实时数据，' + headers.length + ' 台设备，' + rows.length + ' 项指标'"
        >
          <table ref="matrixTable" class="data invtable" :style="{ minWidth: 260 + headers.length * 108 + 'px' }">
            <thead>
              <tr>
                <th scope="col">{{ matrix[0][0]?.value || '监测指标' }}</th>
                <th scope="col" v-for="(h, i) in headers" :key="i" :class="tone(h)" :title="String(h.value)">
                  {{ String(h.value).split(' · ')[0] }}
                  <span v-if="String(h.value).includes(' · ')" class="warn" :class="{ faulty: tone(h) === 'faultcol' }">
                    {{ String(h.value).split(' · ')[1] }}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody :key="group">
              <tr v-for="(row, i) in rows" :key="i">
                <th scope="row">
                  <energy-icon class="mini" :name="symbol(row[0].value)" />
                  {{ label(row[0].value) }}
                  <small>{{ unit(row[0].value) }}</small>
                </th>
                <td v-for="(cell, j) in row.slice(1)" :key="j" :class="[tone(headers[j]), { faulty: String(cell.status) === '1' }]">
                  <span v-if="['正常', '异常', '故障', '离线'].includes(cell.value)" :class="cell.value === '正常' ? 'mint' : 'faulty'">
                    {{ cell.value }}
                  </span>
                  <metric-value
                    v-else
                    :value="cell.value"
                    :digits="/温度|电压|频率/.test(row[0].value) ? 1 : 2"
                    :scope="headers[j]?.value"
                    quiet
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="no-values">{{ pending ? '正在读取子阵数据' : '暂无设备数据' }}</div>
      </metric-card>
    </main>
    <div v-if="choosing" class="aux-layer arrays" @click.self="closePicker" @keydown.esc="closePicker">
      <section role="dialog" aria-modal="true" aria-label="选择子阵" class="aux-panel">
        <header>
          <h2>选择子阵</h2>
          <button class="aux-x" ref="dismiss" @click="closePicker" aria-label="关闭选择子阵"><energy-icon name="close" /></button>
        </header>
        <div class="array-grid">
          <button v-for="item in choices" :key="item" class="btn" :aria-pressed="String(item === group)" @click="pick(item)">
            {{ item }}
          </button>
        </div>
        <p v-if="!choices.length" class="no-values">暂无子阵</p>
      </section>
    </div>
    <StationPoints v-if="weijiazhuang" :open="pointsOpen" :sources="sources" @close="closePoints" />
  </screen-board>
</template>
<script>
import liveStation from '@/data/liveStation'
import { inverterReadings, stationReadings, subarrayName } from '@/data/stationTelemetry.mjs'
import StationPoints from '@/page/jzsgf/StationPoints'
export default {
  name: 'InverterScreen',
  components: { StationPoints },
  mixins: [liveStation],
  props: { weijiazhuang: Boolean, distributed: Boolean },
  data: () => ({
    overflow: false,
    scroll: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    paused: false,
    focused: false,
    group: '',
    choices: [],
    sources: [],
    pointsOpen: false,
    choosing: false,
    message: '',
    statusDetail: '',
    data: {},
    pending: false,
  }),
  computed: {
    project() {
      return this.weijiazhuang ? '韦家庄光伏电站' : this.$route.query.projectName || (this.distributed ? '分布式光伏' : '椿丰光伏电站')
    },
    totals() {
      return this.data.inverterDataStatistics?.childs || []
    },
    others() {
      return (this.data.inverterData || this.data.otherStatistics)?.childs || []
    },
    matrix() {
      return this.data.inverterCurrentData?.list || this.data.realTimeData || []
    },
    headers() {
      return (this.matrix[0] || []).slice(1)
    },
    rows() {
      return this.matrix.slice(1)
    },
    offline() {
      return this.headers.filter((h) => /离线/.test(h.value)).length
    },
  },
  watch: {
    matrix() {
      this.$nextTick(this.measure)
    },
    choosing(v) {
      this.$nextTick(() => this.$refs[v ? 'dismiss' : 'picker']?.focus())
    },
  },
  mounted() {
    this.refresh()
    if (this.weijiazhuang || this.distributed) this.$bus.$on('refreshData', this.refresh)
    else this.timer = setInterval(this.refresh, 30000)
  },
  beforeDestroy() {
    this.version++
    clearInterval(this.timer)
    clearInterval(this.scrollTimer)
    this.$bus.$off('refreshData', this.refresh)
  },
  methods: {
    measure() {
      const el = this.$refs.table
      // Use layout height. A changing cell must never turn auto-scrolling on.
      this.overflow = !!el && this.$refs.matrixTable.offsetHeight > el.clientHeight + 2
      if (!this.overflow) {
        clearInterval(this.scrollTimer)
        this.scrollTimer = null
        return
      }
      if (!this.scrollTimer)
        this.scrollTimer = setInterval(() => {
          const table = this.$refs.table
          if (!table || document.hidden || this.paused || this.focused || !this.scroll || this.pointsOpen || this.choosing) return
          const end = table.scrollHeight - table.clientHeight
          table.scrollTop = table.scrollTop >= end - 1 ? 0 : Math.min(end, table.scrollTop + Math.floor(table.clientHeight * 0.75))
        }, 8000)
    },
    label(v) {
      return String(v || '').split(/[（(]/)[0]
    },
    unit(v) {
      const u = String(v || '').match(/[（(](.*)[）)]/)?.[1] || ''
      return /视在功率/.test(v) && /^kw$/i.test(u) ? u + ' · 待核' : u.replace('HZ', 'Hz').replace('kVar', 'kvar')
    },
    symbol(v) {
      return /电流/.test(v)
        ? 'current'
        : /电压/.test(v)
        ? 'voltage'
        : /频率/.test(v)
        ? 'pulse'
        : /温度/.test(v)
        ? 'temperature'
        : /电量/.test(v)
        ? 'generation'
        : 'power'
    },
    tone(h) {
      return /故障/.test(h?.value) || String(h?.status) === '1' ? 'faultcol' : /离线|缺测/.test(h?.value) ? 'offcol' : ''
    },
    closePoints() {
      this.pointsOpen = false
      this.$nextTick(() => this.$refs.pointButton?.focus())
    },
    closePicker() {
      this.choosing = false
    },
    pick(item) {
      this.closePicker()
      if (item === this.group) return
      this.group = item
      this.data = {}
      if (this.weijiazhuang) this.drawStation()
      else this.refresh(true)
    },
    applyStation(snapshot, error) {
      this.snapshot = snapshot
      const d = stationReadings(snapshot, error)
      this.sources = d.sources
      this.message = d.status
      this.statusDetail = d.statusDetail
      this.groups = [...new Set((snapshot?.inverters?.devices || []).map((r) => Math.ceil(r.number / 10)))]
      this.choices = this.groups.map(subarrayName)
      if (!this.choices.includes(this.group)) this.group = this.choices[0] || ''
      this.drawStation()
    },
    drawStation() {
      this.data = inverterReadings(this.snapshot, this.groups[this.choices.indexOf(this.group)])
    },
    async refresh(force = false) {
      if (this.weijiazhuang) return this.loadStation(true)
      if (this.pending && force !== true) return
      this.pending = true
      const v = (this.version = (this.version || 0) + 1)
      try {
        let res
        if (this.distributed) {
          const api = await import('@/api/fbsgf')
          res = await api.inverterMonitoring()
        } else {
          const api = await import('@/api/jzsgf')
          if (!this.choices.length) {
            const list = await api.listSubmatrix()
            if (this._isDestroyed || this.version !== v) return
            this.choices = list?.data || []
            this.group = this.choices[0] || ''
          }
          res = await api.bpvInverterMonitoring({ submatrix: this.group || null })
        }
        if (this._isDestroyed || this.version !== v) return
        this.data = res?.data || {}
        this.message = res?.data ? '' : '暂无子阵数据'
      } catch {
        if (this.version === v) {
          this.data = {}
          this.message = '逆变器数据暂不可用'
        }
      } finally {
        if (this.version === v) this.pending = false
      }
    },
  },
}
</script>
