<template>
  <screen-board page="12" :project="$route.query.projectName || '充电项目'" @keydown.esc.native="close" @click.native="close">
    <template #crumb>
      <energy-icon name="next" />
      <span>充电桩监测</span>
    </template>
    <p class="notice" v-if="message">{{ message }}</p>
    <main class="stage chargingStage">
      <div class="upper">
        <div class="stack">
          <metric-card class="charge-total" label="充电桩数据"><metric-rows horizontal :items="counts" /></metric-card>
          <metric-card label="充电枪状态" class="gunbox">
            <div class="gun">
              <div class="ring">
                <span class="donut" :style="{ background: donut }"></span>
                <div>
                  <metric-value
                    :value="online.value"
                    :unit="online.unit"
                    :digits="Number.isInteger(Number(online.value)) ? 0 : 1"
                    class="mint"
                  />
                  <br />
                  <small>{{ online.label || '在线率' }}</small>
                </div>
              </div>
              <div>
                <metric-rows :items="parts" />
                <metric-rows :items="spear.slice(0, 2)" />
              </div>
            </div>
          </metric-card>
        </div>
        <div class="charging">
          <div class="across">
            <h3>
              <energy-icon name="charge" />
              快充桩分布
            </h3>
            <span class="chip">{{ piles.length }} 台&emsp;{{ idle }} 台空闲</span>
          </div>
          <div class="piles">
            <button
              v-for="(item, i) in piles"
              class="pile"
              type="button"
              :key="item.label"
              :aria-expanded="String(active === item.label)"
              @click.stop="open(item, i)"
              ref="piles"
            >
              <img src="@/board/art/pile.png" alt="" />
              <b>{{ item.label }}</b>
              <span :class="{ warn: /故障|异常/.test(state(item)), idle: /空闲/.test(state(item)) }">{{ state(item) }}</span>
            </button>
          </div>
          <div v-if="selected" class="aux-layer pile-info" @click.self.stop="close">
            <section role="dialog" :aria-label="selected.label" class="aux-panel" @click.stop>
              <header>
                <h2>{{ selected.label }}</h2>
                <button class="aux-x" ref="dismiss" aria-label="关闭充电详情" @click="close"><energy-icon name="close" /></button>
              </header>
              <div class="across live-session" v-for="(v, j) in selected.childs" :key="j">
                <span>{{ v.label }}</span>
                <metric-value v-if="/电流|电压|费用|功率|电量/.test(v.label)" :value="v.value" :unit="v.unit" :scope="selected.label" />
                <b v-else :class="{ warn: /故障|异常/.test(v.value) }">{{ v.value ?? '—' }} {{ v.unit }}</b>
              </div>
              <p v-if="!selected.childs?.length" class="no-values">暂无充电会话</p>
            </section>
          </div>
        </div>
        <div class="stack">
          <status-panel :group="d.devOpsData" />
          <metric-card class="pile-status" label="充电桩状态">
            <div class="rate" v-for="(r, i) in d.stationStatusData?.childs" :key="i">
              <p>
                <energy-icon :name="r.label" />
                {{ r.label }}
              </p>
              <div class="track green"><div :style="{ width: percent(r.value) }"></div></div>
              <metric-value :value="r.value" :digits="Number.isInteger(Number(r.value)) ? 0 : 2" :unit="r.unit" />
            </div>
          </metric-card>
        </div>
      </div>
      <div class="trendrow">
        <metric-trend
          v-for="(chart, k) in (d.chartList || []).slice(0, 3)"
          :key="k"
          :data="chart"
          :bar="k === 2"
          :hint="k === 2 ? '单位待核' : ''"
        />
      </div>
    </main>
  </screen-board>
</template>
<script>
import { chargeStationMonitor } from '@/api/cdxm'
import feed from '@/board/feed'
export default {
  mixins: [feed(chargeStationMonitor)],
  data: () => ({ active: null }),
  computed: {
    counts() {
      return (this.d.stationData?.childs || []).map((r) => ({ ...r, label: r.label.replace('充电桩总数', '总数'), unit: r.unit || '台' }))
    },
    piles() {
      return this.d.inUseData?.childs || []
    },
    selected() {
      return this.piles.find((v) => v.label === this.active)
    },
    idle() {
      return this.piles.filter((m) => this.state(m).includes('空闲')).length
    },
    spear() {
      return this.d.spearStatusData?.childs || []
    },
    online() {
      return this.spear[2] || {}
    },
    parts() {
      const entries = this.d.chartList?.[3]?.childs?.[0]?.childs || []
      const sum = entries.reduce((r, item) => r + Number(item.value), 0)
      return entries.map((item) => ({ ...item, value: sum > 0 && item.value != null ? (Number(item.value) * 100) / sum : null, unit: '%' }))
    },
    donut() {
      return this.parts[0]?.value != null ? 'conic-gradient(#5ce1ca ' + this.percent(this.parts[0].value) + ',#658dae 0)' : '#254160'
    },
  },
  methods: {
    state(item) {
      return String(item.childs?.[0]?.value || '暂无状态')
    },
    open(item, i) {
      this.trigger = this.$refs.piles[i]
      this.active = item.label
      this.$nextTick(() => this.$refs.dismiss?.focus())
    },
    close() {
      if (!this.active) return
      this.active = null
      this.trigger?.focus({ preventScroll: true })
    },
  },
}
</script>
