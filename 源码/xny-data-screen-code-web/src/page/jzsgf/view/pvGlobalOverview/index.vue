<template>
  <screen-board :page="weijiazhuang ? '03' : '06'" :project="name">
    <div class="photo"><img :src="photo" alt="" /></div>
    <p v-if="message" class="notice" role="status" :title="message">{{ message }}</p>
    <main class="stage pv-station">
      <div class="upper">
        <div class="stack">
          <metric-card class="energycard" label="数据一览">
            <production-grid :energy="d.fdData?.childs" :income="d.syData?.childs" />
            <metric-rows class="caps" :items="d.otherData?.childs" />
          </metric-card>
          <status-panel kind="weather" :group="d.envData" />
        </div>
        <div class="photo-caption">
          <div>
            <p>
              <energy-icon name="place" />
              陕西省 · {{ weijiazhuang ? '宝鸡' : '延安' }}市
            </p>
            <h3>{{ name }}</h3>
          </div>
          <router-link
            class="btn"
            :to="{ path: weijiazhuang ? '/weijiazhuang/inverterMonitoring' : '/jzsgf/inverterMonitoring', query: $route.query }"
          >
            逆变器监测
            <energy-icon name="next" />
          </router-link>
        </div>
        <div class="stack">
          <status-panel :group="ops" />
          <status-panel kind="benefit" :group="d.socialBenefit" />
        </div>
      </div>
      <div class="trendrow">
        <metric-trend :data="d.chartList?.[0]" title="总有功功率" />
        <metric-trend :data="d.chartList?.[2]" title="日发电量" bar />
      </div>
    </main>
  </screen-board>
</template>
<script>
import liveStation from '@/data/liveStation'
import { stationReadings } from '@/data/stationTelemetry.mjs'
import stationPhoto from 'station-photo'
import chunfeng from '@/assets/img/jzsgf/bg_cpvo03.png'
export default {
  name: 'jzsgfPvGlobalOverview',
  mixins: [liveStation],
  props: { weijiazhuang: Boolean, fetchOverview: Function },
  data: () => ({ d: {}, message: '' }),
  computed: {
    name() {
      return this.weijiazhuang ? '韦家庄光伏电站' : this.$route.query.projectName || '椿丰光伏电站'
    },
    photo() {
      return this.weijiazhuang ? stationPhoto : chunfeng
    },
    ops() {
      return { label: '运维数据', childs: [...(this.d.devOpsData?.childs || []), ...(this.d.failureData?.childs || [])] }
    },
  },
  mounted() {
    this.$bus.$on('refreshData', this.loadOverview)
    this.loadOverview()
  },
  beforeDestroy() {
    this.$bus.$off('refreshData', this.loadOverview)
  },
  methods: {
    applyStation(snapshot, error) {
      this.d = stationReadings(snapshot, error)
      this.message = this.d.status
    },
    async loadOverview() {
      if (this.weijiazhuang) return this.loadStation()
      if (this.pending) return
      this.pending = true
      try {
        const res = await this.fetchOverview()
        if (this._isDestroyed) return
        this.d = res.data || {}
        this.message = res.data ? '' : '暂无场站数据'
      } catch {
        if (!this._isDestroyed) {
          this.d = {}
          this.message = '场站数据暂不可用'
        }
      } finally {
        this.pending = false
      }
    },
  },
}
</script>
