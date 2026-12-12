<template>
  <screen-board page="11" :project="$route.query.projectName || '储能项目'">
    <template #crumb>
      <energy-icon name="next" />
      <span>储能设备监测</span>
    </template>
    <p class="notice" v-if="message">{{ message }}</p>
    <main class="stage storage">
      <metric-card label="储能信息监测" class="battery">
        <img class="cellImg" src="@/board/art/cell.png" alt="储能舱模型" />
        <metric-rows class="battrs" :items="info.slice(0, 3)" />
        <div v-for="(r, i) in info.slice(3)" :key="i" class="meter">
          <div class="across">
            <p>
              <energy-icon :name="i ? 'soh' : 'soc'" />
              {{ r.label }}
            </p>
            <metric-value :value="r.value" :unit="r.unit || ''" class="mint" />
          </div>
          <div class="track green"><div :style="{ width: percent(r.value) }"></div></div>
        </div>
      </metric-card>
      <div class="stack">
        <metric-card label="运维数据" class="storeop"><metric-rows horizontal :items="d.devOpsData?.childs" /></metric-card>
        <metric-card label="运行监测" class="storemon">
          <metric-rows v-for="(row, i) in running" :key="i" horizontal :items="row" />
        </metric-card>
        <metric-card label="异常状态分析" class="alertbox" icon="warning">
          <template #total>
            <span>历史记录&emsp;共 {{ alarms.length }} 条</span>
            <button v-if="pages > 1" class="btn" @click="rotate = !rotate">
              <energy-icon name="play" />
              {{ rotate ? '暂停轮播' : '自动翻页' }}
            </button>
            <div class="tabs" v-if="pages > 1">
              <button
                v-for="p in pages"
                :key="p"
                :aria-label="'历史告警第 ' + p + ' 页'"
                :class="{ active: page === p }"
                @click="
                  page = p
                  rotate = false
                "
              >
                {{ p }}
              </button>
            </div>
          </template>
          <table v-if="alarms.length" class="data alerts">
            <thead>
              <tr>
                <th v-for="(s, k) in d.warnList[0]" :key="k" scope="col">{{ s }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, i) in alarms.slice((page - 1) * 5, page * 5)" :key="i">
                <th scope="row" :title="a[0]">{{ a[0] }}</th>
                <td v-for="(v, k) in a.slice(1)" :key="k" :title="v">{{ v }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="no-values">{{ pending ? '正在读取' : '暂无告警记录' }}</div>
        </metric-card>
      </div>
    </main>
  </screen-board>
</template>
<script>
import feed from '@/board/feed'
import { newDeviceMonitor } from '@/api/cnxm'
export default {
  mixins: [feed(newDeviceMonitor)],
  data: () => ({ page: 1, rotate: !matchMedia('(prefers-reduced-motion: reduce)').matches }),
  computed: {
    alarms() {
      return (this.d.warnList || []).slice(1)
    },
    pages() {
      return Math.ceil(this.alarms.length / 5)
    },
    info() {
      return this.d.storageInfoMonitor?.childs || []
    },
    running() {
      const rows = this.d.runningMonitor?.childs || []
      return Array.from({ length: Math.ceil(rows.length / 5) }, (_, i) => rows.slice(i * 5, i * 5 + 5))
    },
  },
  watch: {
    pages(n) {
      if (this.page > n) this.page = 1
    },
  },
  mounted() {
    this.alarmTimer = setInterval(() => {
      if (!document.hidden && this.pages > 1 && this.rotate) this.page = (this.page % this.pages) + 1
    }, 8000)
  },
  beforeDestroy() {
    clearInterval(this.alarmTimer)
  },
}
</script>
