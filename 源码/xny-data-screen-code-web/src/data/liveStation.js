import { getToken } from '@/utils/auth'
import { readDashboard } from '@/api/dashboard'

export default {
  beforeDestroy() {
    if (this.stationRequest) this.stationRequest.abort()
  },
  methods: {
    async loadStation(detail = false) {
      const token = getToken()
      if (this.stationToken === token && (this.stationRequest || Date.now() < this.nextStationRead)) return
      if (this.stationRequest) this.stationRequest.abort()
      if (this.stationToken !== token || !token) this.applyStation(null, token ? '读取中' : '请登录后查看')
      this.stationToken = token
      this.nextStationRead = Date.now() + 15000
      if (!token) return
      const controller = new AbortController()
      this.stationRequest = controller
      const timeout = setTimeout(() => controller.abort(), 8000)
      let snapshot = null
      let error = ''
      try {
        const path = '/telemetry/weijiazhuang' + (detail ? '?view=inverters' : '')
        const data = await readDashboard(path, token, controller.signal)
        if (!data.stations) throw new Error('收数服务暂不可用')
        snapshot = data
      } catch (e) {
        error = ['请登录后查看', '暂无场站查看权限', '登录已过期，请重新登录'].includes(e.message) ? e.message : '收数服务暂不可用'
      } finally {
        clearTimeout(timeout)
        if (this.stationRequest === controller) {
          this.stationRequest = null
          if (!this._isDestroyed && token === getToken()) this.applyStation(snapshot, error)
        }
      }
    },
  },
}
