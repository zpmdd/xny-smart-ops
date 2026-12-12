<template>
  <screen-board page="15" :project="$route.query.projectName || '分布式光伏'">
    <div class="photo campusphoto"><img src="@/assets/img/fbsgf/bg_sp018.png" alt="" /></div>
    <p v-if="message" class="notice">{{ message }}</p>
    <main class="stage cleaning" :class="{ 'pause-schematic': !playing }">
      <div class="stack">
        <metric-card label="数据一览"><metric-rows :items="d.dataView?.childs" /></metric-card>
        <metric-card label="在线设备信息">
          <div class="robots">
            <button v-for="(m, i) in online" :aria-pressed="String(number(m) === active)" :key="i" @click="choose(m)">
              <energy-icon name="robot" />
              {{ m.childs[0]?.value }}
              <energy-icon name="next" />
            </button>
            <small>{{ online.length ? '当前列表显示 ' + online.length + ' 项' : '暂无在线设备信息' }}</small>
            <details v-if="offline.length">
              <summary>长期离线设备（{{ offline.length }}）</summary>
              <div v-for="(m, i) in offline" :key="i">
                <p v-for="(v, k) in m.childs" :key="k">{{ v.label }}&emsp;{{ v.value }}{{ v.unit }}</p>
              </div>
            </details>
          </div>
        </metric-card>
      </div>
      <div class="clean-motion">
        <div v-if="working" class="sweep-paths" aria-hidden="true">
          <i
            v-for="([x, y, w, h, tx, ty, len], i) in runs"
            :key="i"
            :style="{
              left: x - 36 + 'px',
              top: y - 152 + 'px',
              '--dx': tx + 'px',
              '--dy': ty + 'px',
              '--length': len + 's',
              animationDelay: -len * 0.25 + 's',
            }"
          >
            <b :style="{ width: Math.hypot(w, h) + 'px', transform: 'translateX(-50%) rotate(' + Math.atan2(h, w) + 'rad)' }"></b>
          </i>
        </div>
        <div v-if="working" class="sketch-control">
          <span>屋面清洗示意 · 非实时轨迹</span>
          <button class="btn" @click="playing = !playing">{{ playing ? '暂停示意' : '播放示意' }}</button>
        </div>
      </div>
      <metric-card :label="detail[0]?.value || '清洗设备'" icon="robot" class="detailrobot">
        <span v-if="detail.length" slot="total" class="chip">{{ detail[3]?.value }}</span>
        <div v-if="detail.length" class="robotdata">
          <div v-for="(r, i) in detail" class="across" :key="i">
            <span>
              <energy-icon :name="icons[i] || 'report'" />
              {{ r.label }}
            </span>
            <b>{{ r.value ?? '—' }} {{ r.unit }}</b>
          </div>
        </div>
        <p v-else class="no-values">{{ detailMessage || '暂无设备明细' }}</p>
      </metric-card>
    </main>
  </screen-board>
</template>
<script>
import feed from '@/board/feed'
import { hfqxGlobalView, detailEquipment } from '@/api/hfqx'
export default {
  mixins: [feed(hfqxGlobalView, 60000)],
  data: () => ({
    active: null,
    detail: [],
    detailMessage: '',
    playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    icons: ['robot', 'scan', 'chip', 'pulse', 'route', 'normal', 'place', 'route', 'normal', 'duration'],
    runs: [
      [601, 376, 70, 39, 37, -21, 5],
      [920, 268, 54, 34, 57, -20, 9],
      [675, 619, 88, -34, 299, 207, 15],
      [743, 590, 80, -29, 299, 207, 15],
      [1181, 584, 45, 27, 126, -62, 7],
    ],
  }),
  computed: {
    online() {
      return (this.d.onlineEquipmentData?.childs || []).filter((m) => m.childs?.length)
    },
    offline() {
      return this.d.ltOffLineEquipmentData?.childs || []
    },
    working() {
      return this.detail.some((v) => v.value === '工作中')
    },
  },
  methods: {
    number(m) {
      return m?.childs?.[1]?.value
    },
    afterFeed() {
      this.choose(this.online.find((m) => this.number(m) === this.active) || this.online[0])
    },
    async choose(m) {
      const id = this.number(m),
        seq = (this.seq = (this.seq || 0) + 1)
      if (this.active !== id) this.detail = []
      this.active = id
      if (id == null) {
        this.detailMessage = '暂无可用设备'
        return
      }
      this.detailMessage = '读取中'
      try {
        const r = await detailEquipment({ deviceNumber: id })
        if (seq !== this.seq || this._isDestroyed) return
        this.detail = r.data?.equipmentDetail || []
        this.detailMessage = ''
      } catch {
        if (seq === this.seq) {
          this.detail = []
          this.detailMessage = '明细读取失败'
        }
      }
    },
  },
}
</script>
