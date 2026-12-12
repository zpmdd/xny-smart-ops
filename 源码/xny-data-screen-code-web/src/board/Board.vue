<template>
  <div class="energy-board" :data-page="page" :style="{ '--zoom': zoom }">
    <div class="board-art" v-html="landscape"></div>
    <slot name="map" />
    <header class="head">
      <div class="board-art" v-html="crest"></div>
      <img src="./art/logo.png" alt="中国能源建设集团陕西省电力设计院有限公司" />
      <div class="brand">
        <h1>新能源<b>+</b>智慧运维管理平台</h1>
      </div>
      <BoardClock />
    </header>
    <div class="nav">
      <div class="crumb">
        <span v-if="page === '01'">
          <EnergyIcon name="globe" />
          &emsp;全国总览
        </span>
        <template v-else>
          <router-link :to="countryTo">
            <EnergyIcon name="globe" />
            全国总览
          </router-link>
          <EnergyIcon name="next" />
          <span v-if="page === '02'">陕西省</span>
          <template v-else>
            <router-link to="/province">陕西省</router-link>
            <EnergyIcon name="next" />
            <span class="project-title" :title="title">{{ title }}</span>
          </template>
        </template>
        <slot name="crumb" />
      </div>
      <div class="navtools">
        <slot name="tools" />
        <div class="tabs" v-if="tabs.length > 1">
          <button v-for="tab in tabs" :key="tab.path" :class="{ active: $route.path === tab.path }" @click="go(tab)">
            <EnergyIcon :name="icons[tab.label] || 'overview'" />
            {{ tab.label }}
          </button>
        </div>
      </div>
    </div>
    <slot />
  </div>
</template>
<script>
import { crest, landscape } from './icons'
import BoardClock from './Clock.vue'
const zoom = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
export default {
  components: { BoardClock },
  props: { countryTo: { type: String, default: '/country' }, page: String, project: String, links: Array },
  data: () => ({
    crest,
    landscape,
    zoom: zoom(),
    icons: { 全局总览: 'overview', 系统架构图: 'connect', 逆变器监测: 'inverter', 风机监测: 'wind', 清洗设备: 'robot' },
  }),
  computed: {
    title() {
      return this.project || this.$route.query.projectName || this.$parent.$parent.projectName || ''
    },
    tabs() {
      return this.links || this.$parent.$parent.sideList || []
    },
  },
  mounted() {
    window.addEventListener('resize', this.fit)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.fit)
  },
  methods: {
    fit() {
      this.zoom = zoom()
      this.$emit('zoom', this.zoom)
    },
    go(tab) {
      if (this.$route.path !== tab.path) this.$router.replace({ path: tab.path, query: this.$route.query })
    },
  },
}
</script>
