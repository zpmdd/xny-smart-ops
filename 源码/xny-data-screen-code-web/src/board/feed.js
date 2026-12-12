import { getToken } from '@/utils/auth'
// Keep the original cadence, discard late responses and stop listening only for this screen.
export default function feed(request, period = 5000) {
  return {
    data: () => ({ d: {}, message: '', pending: false }),
    mounted() {
      this.fetchBoard()
      if (period === 5000) this.$bus.$on('refreshData', this.fetchBoard)
      else if (period) this.feedTimer = setInterval(this.fetchBoard, period)
    },
    beforeDestroy() {
      clearInterval(this.feedTimer)
      this.$bus.$off('refreshData', this.fetchBoard)
    },
    methods: {
      async fetchBoard() {
        if (this.pending) return
        this.pending = true
        const token = getToken()
        try {
          const res = await request()
          if (this._isDestroyed || getToken() !== token) return
          if (!res?.data) throw new Error('empty feed')
          this.message = ''
          this.d = res.data
          if (this.afterFeed) this.afterFeed(res.data)
        } catch {
          if (!this._isDestroyed) {
            this.message = '暂时无法获取最新数据'
            this.d = {}
          }
        } finally {
          this.pending = false
        }
      },
      percent(value) {
        return Math.min(100, Math.max(0, parseFloat(value) || 0)) + '%'
      },
    },
  }
}
