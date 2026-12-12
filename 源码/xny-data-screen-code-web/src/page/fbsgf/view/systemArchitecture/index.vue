<template>
  <screen-board page="09" :project="$route.query.projectName || '分布式光伏'">
    <p v-if="message" class="notice">{{ message }}</p>
    <main class="stage system" :class="{ 'pause-schematic': !playing }">
      <div class="stack">
        <metric-card label="逆变器设备数据"><metric-rows :items="d.inverterDeviceData?.childs" /></metric-card>
        <metric-card label="储能设备数据" class="storagedata">
          <router-link v-if="allowed" slot="total" class="btn" to="/cnxm/deviceMonitor">
            储能监测
            <energy-icon name="next" />
          </router-link>
          <metric-rows class="tgroup" :items="d.storageDeviceData?.childs" />
          <metric-rows :items="d.electricData?.childs" />
        </metric-card>
      </div>
      <div class="wiring">
        <img src="@/assets/img/fbsgf/bg_psad03.png" alt="市电进线、逆变器与储能并网和离网回路" />
        <div class="wiringHead">
          <b>
            <energy-icon name="connect" />
            光储充系统架构
          </b>
          逆变器与储能回路
        </div>
        <div class="sketch-control">
          <span>线路示意 · 不表示实时潮流</span>
          <button class="btn" @click="playing = !playing">{{ playing ? '暂停示意' : '播放示意' }}</button>
        </div>
        <div class="sketch-lines" aria-hidden="true">
          <i
            v-for="(x, i) in paths"
            :key="i"
            :style="{
              left: x - 512 + 'px',
              top: i >= 8 ? '235px' : '403px',
              '--travel': i === 9 ? '107px' : '123px',
              animationDelay: -(i % 3) * 0.6 + 's',
            }"
          ></i>
        </div>
        <div class="wiringData" v-if="matrix.length">
          <div v-for="(h, j) in columns.slice(0, 8)" :key="j" class="circuit" :style="{ left: locations[j] + 'px' }">
            <h3 :title="h.value">{{ String(h.value || '—').replace(/(.+)逆变器$/, '$1\n逆变器') }}</h3>
            <metric-value v-for="(row, k) in matrix.slice(1)" :key="k" :value="row[j + offset]?.value" :digits="k === 0 ? 1 : 2" quiet />
          </div>
          <div class="circuit unitcol">
            <h3>监测量</h3>
            <span v-for="(row, k) in matrix.slice(1)" :key="k">{{ offset ? row[0]?.value : ['I (A)', 'P (kW)', 'COS'][k] }}</span>
          </div>
          <component :is="allowed ? 'router-link' : 'div'" class="toBattery" to="/cnxm/deviceMonitor">
            储能蓄电池
            <br />
            <span class="chip">
              {{ d.storageStatus || '—' }}
              <energy-icon v-if="allowed" name="next" />
            </span>
            <small v-if="checkStatus" class="warn">功率为零 · 状态待核</small>
          </component>
        </div>
        <div class="more-circuits" v-if="columns.length > 8">
          <p v-for="(c, j) in columns.slice(8)" :key="j">
            {{ c.value }}&emsp;
            <span v-for="(r, i) in matrix.slice(1)" :key="i">{{ r[0]?.value }} {{ r[j + 8 + offset]?.value }}&emsp;</span>
          </p>
        </div>
      </div>
    </main>
  </screen-board>
</template>
<script>
import feed from '@/board/feed'
import { systemArchitecture } from '@/api/fbsgf'
export default {
  mixins: [feed(systemArchitecture)],
  data: () => ({
    playing: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    locations: [47, 178, 309, 439, 570, 819, 949, 1080],
    paths: [560, 691, 822, 952, 1083, 1332, 1462, 1593, 1665, 1688],
  }),
  computed: {
    allowed() {
      return this.$store.state.user.menuIds.includes('10300')
    },
    checkStatus() {
      const power = this.d.electricData?.childs?.find((item) => /储能有功功率/.test(item.label))
      return (
        /放电中|充电中/.test(this.d.storageStatus) && power?.value != null && String(power.value).trim() !== '' && Number(power.value) === 0
      )
    },
    matrix() {
      return this.d.realTimeData || []
    },
    offset() {
      return !this.matrix[0]?.[0]?.value || /^(I|电流|监测量)/.test(this.matrix[1]?.[0]?.value || '') ? 1 : 0
    },
    columns() {
      return (this.matrix[0] || []).slice(this.offset)
    },
  },
}
</script>
