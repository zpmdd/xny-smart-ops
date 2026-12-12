<template>
  <screen-board page="13" :project="$route.query.projectName || '风电项目'">
    <span slot="tools" class="chip warn">风向为固定值 · 数据口径待核</span>
    <p v-if="message" class="notice">{{ message }}</p>
    <div class="photo windphoto">
      <img src="@/board/art/wind-still.jpg" alt="" />
      <video
        ref="cut"
        :class="{ ready }"
        src="@/board/art/wind-cutaway.mp4"
        muted
        loop
        playsinline
        preload="metadata"
        @playing="ready = true"
      ></video>
    </div>
    <main class="stage windstage">
      <div class="stack">
        <metric-card label="数据一览" class="wdata">
          <div class="genCap" v-for="(m, i) in d.dataView?.childs" :key="i">
            <p>
              <energy-icon name="tower" />
              {{ m.label }}
            </p>
            <metric-value :value="m.value" :unit="m.unit" class="cyan" />
          </div>
          <production-grid :energy="d.fdData?.childs" :income="d.syData?.childs" />
        </metric-card>
        <metric-trend :data="d.chartList?.[0]" />
      </div>
      <div class="windScene">
        <div class="windnote">
          <div class="across">
            <h3>
              <energy-icon name="wind" />
              风机运行概况
            </h3>
            <button
              class="btn cutaway"
              @click="
                playing = !playing
                play()
              "
            >
              {{ playing ? '暂停剖面' : '播放剖面' }}
            </button>
            <router-link class="btn" :to="{ path: '/fdxm/blowerMonitor', query: $route.query }">
              查看模拟明细
              <energy-icon name="next" />
            </router-link>
          </div>
          <div class="windind">
            <div>
              <p>
                <energy-icon name="direction" />
                {{ direction.label || '当前风向' }}
              </p>
              <b class="warn">
                {{ direction.value || '—' }}
                <small>固定值</small>
              </b>
            </div>
            <metric-rows horizontal :items="current.slice(1)" />
          </div>
        </div>
        <div class="card windcount"><metric-rows horizontal :items="d.fanMonitor?.childs" /></div>
      </div>
      <div class="stack">
        <status-panel kind="benefit" :group="d.socialContribution" />
        <status-panel :group="d.devOpsData" />
        <metric-trend :data="d.chartList?.[1]" />
      </div>
    </main>
  </screen-board>
</template>
<script>
import { windGlobalView } from '@/api/fdxm'
import feed from '@/board/feed'
export default {
  mixins: [feed(windGlobalView, 0)],
  data: () => ({ playing: !matchMedia('(prefers-reduced-motion: reduce)').matches, ready: false }),
  computed: {
    current() {
      return this.d.currentData?.childs || []
    },
    direction() {
      return this.current[0] || {}
    },
  },
  mounted() {
    document.addEventListener('visibilitychange', this.play)
    this.play()
  },
  beforeDestroy() {
    document.removeEventListener('visibilitychange', this.play)
    this.$refs.cut?.pause()
  },
  methods: {
    play() {
      const el = this.$refs.cut
      if (!el) return
      if (document.hidden || !this.playing) el.pause()
      else
        el.play().catch(() => {
          this.playing = false
        })
    },
  },
}
</script>
