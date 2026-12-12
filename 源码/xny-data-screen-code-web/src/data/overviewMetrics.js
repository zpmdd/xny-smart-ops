import { dashboard } from './overview.mjs'
import { getToken } from '@/utils/auth'

import { readDashboard } from '@/api/dashboard'

export default {
  data() { return dashboard(null, null, '正在读取生产数据') },
  mounted() {
    this.$bus.$on('refreshData', this.refreshMetrics)
    this.refreshMetrics()
  },
  beforeDestroy() {
    this.$bus.$off('refreshData', this.refreshMetrics)
    if (this.overviewRequest) this.overviewRequest.abort()
  },
  methods: {
    async refreshMetrics() {
      const token = getToken()
      if (this.overviewToken === token && (this.overviewRequest || Date.now() < this.nextOverview)) return
      if (this.overviewRequest) this.overviewRequest.abort()
      if (token !== this.overviewToken) Object.assign(this, dashboard(null, null, '正在读取生产数据'))
      this.overviewToken = token
      this.nextOverview = Date.now() + 30000
      if (!token) { Object.assign(this, dashboard(null, null, '请登录生产大屏查看数据')); return }
      const controller = new AbortController()
      this.overviewRequest = controller
      const timeout = setTimeout(() => controller.abort(), 8500)
      const apply = state => {
        if (!this._isDestroyed && this.overviewRequest === controller && getToken() === token) Object.assign(this, state)
      }
      try {
        const scope = this.$route.name === 'province' ? { provinceCode: '610000' } : {}
        const data = await readDashboard('/mapData/liveOverview', token, controller.signal, { method: 'POST', body: JSON.stringify(scope) })
        if (![data.projects, data.meters, data.devices].every(Array.isArray) || !data.asOf) throw new Error('生产数据暂不可用')
        const snapshots = {}
        const external = data.projects.filter(p => /^[a-z0-9][a-z0-9-]*$/.test(data.profiles?.[p.id]?.telemetryKey || ''))
        await Promise.all(external.map(async p => {
          try {
            snapshots[p.id] = await readDashboard('/telemetry/' + data.profiles[p.id].telemetryKey, token, controller.signal)
          } catch { /* Other stations still contribute when this feed is unavailable. */ }
        }))
        apply(dashboard(data, snapshots))
      } catch (e) {
        const message = ['请登录后查看', '暂无场站查看权限', '登录已过期，请重新登录'].includes(e.message) ? e.message : '生产数据暂不可用'
        apply(dashboard(null, null, message))
      } finally {
        clearTimeout(timeout)
        if (this.overviewRequest === controller) this.overviewRequest = null
      }
    },
  },
}
