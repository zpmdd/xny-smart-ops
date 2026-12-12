<template>
  <div class="map-page" @click="close(false)" @keydown.esc.stop="close()">
    <screen-side v-if="!$route.meta.standalone" v-show="!moving" :back="prov" :back-to="prov ? countryTo : ''" :side-list="menu" />
    <screen-board ref="board" :country-to="countryTo" :page="prov ? '02' : '01'" @zoom="resize" :class="{ 'is-flying': moving }">
      <div slot="map" class="board-art" v-html="scene"></div>
      <template slot="tools">
        <button v-if="active.length" class="btn" @click="filter(0)">显示全部项目</button>
        <span v-if="prov" class="map-summary">
          <energy-icon name="layers" />
          陕西省项目分布&emsp;{{ filtered.length }} / {{ projects.length }}
        </span>
        <span v-else>统计范围&emsp;全部授权项目</span>
        <button v-if="prov && filtered.length > 6" class="btn" @click="more">
          第 {{ offset + 1 }} / {{ Math.ceil(filtered.length / 6) }} 页&emsp;下一页
        </button>
        <button id="motion" class="btn" :aria-pressed="String(motion)" @click="toggle">
          <energy-icon name="play" />
          推进动效&emsp;{{ motion ? '开' : '关' }}
        </button>
      </template>
      <button v-if="!prov" v-show="filtered.length" class="map-go" aria-label="进入陕西省" @click="openProvince">
        <span>
          陕西省&emsp;{{ filtered.length }} 个项目
          <energy-icon name="next" />
        </span>
      </button>
      <main v-if="!prov" class="stage national-stage">
        <div class="nat-stack">
          <metric-card label="项目总数" unit="按类型">
            <div class="typegrid">
              <div class="ring">
                <span class="donut" :style="{ background: donut }"></span>
                <div>
                  <metric-value :value="totalItems.value" :digits="0" />
                  <br />
                  <small>个项目</small>
                </div>
              </div>
              <div class="typeList">
                <div v-for="(item, i) in totalItems.childs" :key="i">
                  <energy-icon :name="kindKeys[i]" class="type-icon" />
                  {{ short[i] }}
                  <b>{{ item.value }}</b>
                </div>
              </div>
            </div>
          </metric-card>
          <summary-group v-for="(group, j) in groups" :key="j" :group="group" :tone="tones[j]" />
        </div>
        <section v-if="flows.childs.length" class="flowband">
          <h3>
            <energy-icon name="charger-flow" />
            储充累计电量
            <small>万kWh</small>
          </h3>
          <div v-for="entry in flowRows" :key="entry.name">
            <p>
              <energy-icon :name="entry.icon" />
              {{ entry.name }}
              <small v-if="entry.time">{{ entry.time }}</small>
            </p>
            <metric-value :value="entry.value" />
          </div>
        </section>
        <div class="filters">
          <span>地图项目类型</span>
          <button
            v-for="(label, i) in projectTypes"
            :key="i"
            :class="{ on: active.includes(i + 1) }"
            :aria-pressed="String(active.includes(i + 1))"
            @click="filter(i + 1)"
          >
            <energy-icon :name="kindKeys[i]" class="type-icon" />
            {{ label }}
          </button>
        </div>
      </main>
      <div :class="prov ? 'p-side' : 'nat-stack right national-right'">
        <template v-if="!prov">
          <metric-card :label="devOpsData.label">
            <div v-for="(item, i) in devOpsData.childs" class="arow" :key="item.label">
              <span>
                <energy-icon :name="i ? 'projects' : 'chip'" />
                {{ item.label }}
              </span>
              <metric-value :value="item.value" :digits="0" :unit="item.unit" />
            </div>
          </metric-card>
          <metric-card :label="runStatus.label" :unit="runStatus.unit">
            <div class="station-list">
              <component
                :is="row.route ? 'router-link' : 'div'"
                v-for="(row, i) in central"
                :key="row.id"
                :to="row.route"
                class="station-link"
              >
                <div class="across">
                  <span>
                    <energy-icon name="station-array" />
                    {{ row.label }}
                    <energy-icon v-if="row.route" name="next" />
                  </span>
                  <metric-value :value="row.value" />
                </div>
                <div class="track" :class="{ green: i % 2 }"><div :style="{ width: row.ratio + '%' }"></div></div>
              </component>
              <p v-if="!central.length" class="muted">—</p>
            </div>
          </metric-card>
        </template>
        <metric-card :label="socialBenefit.label">
          <div class="benefit pair">
            <div v-for="(item, i) in socialBenefit.childs" :key="i">
              <span class="emblem" :class="'emblem-' + (i ? 'coal' : 'carbon')"><energy-icon :name="i ? 'coal' : 'carbon'" /></span>
              <p>{{ item.label }}</p>
              <metric-value :value="item.value" :unit="item.unit" />
            </div>
          </div>
        </metric-card>
        <template v-if="prov"><summary-group v-for="(group, j) in groups" :key="j" :group="group" :tone="tones[j]" prov /></template>
        <metric-card :label="totalAccess.label">
          <div :class="{ pair: prov }">
            <div v-for="(item, i) in totalAccess.childs" :key="i" :class="{ period: !prov }">
              <p>
                <energy-icon :name="i ? 'monthly' : 'daily'" />
                {{ item.label.split('（')[0] }}
                <span v-if="item.label.includes('部分')" class="chip warn">部分</span>
              </p>
              <metric-value :value="item.value" :unit="totalAccess.unit" class="cyan" compact />
            </div>
          </div>
        </metric-card>
      </div>
      <template v-if="prov">
        <div class="sites">
          <button
            v-for="site in visibleSites"
            :key="site.project.id"
            class="site"
            :data-page="site.slot"
            :aria-expanded="String(site.project.id === currentId)"
            aria-haspopup="dialog"
            :aria-label="site.city + ' · ' + site.type + ' · ' + site.project.projectName"
            :class="{ left: site.x < 600, offline: site.offline, active: site.project.id === currentId }"
            :style="{ left: site.x - (site.x < 600 ? 290 : 95) + 'px', top: site.y + 'px', '--accent': palette[site.k] }"
            @click.stop="select(site.project.id, $event)"
          >
            <img :src="site.img" alt="" />
            <span class="placard">
              <em>
                <energy-icon name="place" />
                {{ site.city }}
              </em>
              <strong :title="site.primary">
                {{ site.primary }}
                <energy-icon name="next" class="ic" />
              </strong>
              <small :title="site.sub">{{ site.sub }}</small>
            </span>
          </button>
        </div>
        <metric-card v-if="flowRows.length" class="p-flows" label="储充累计电量" unit="万kWh">
          <div class="across" v-for="entry in flowRows" :key="entry.name">
            <p>
              <energy-icon :name="entry.icon" />
              {{ entry.name }}
              <small v-if="entry.time">{{ entry.time }}</small>
            </p>
            <metric-value :value="entry.value" />
          </div>
        </metric-card>
        <div class="map-foot">
          场站位置示意 · 点击模型查看资料
          <br />
          点下方图标筛选地图，右侧为全省统计
        </div>
        <section class="card prov-count" aria-label="按项目类型筛选地图">
          <button
            v-for="(item, i) in [totalItems, ...totalItems.childs]"
            :key="i"
            :aria-pressed="String(i ? active.includes(i) : !active.length)"
            @click="filter(i)"
          >
            <span class="emblem" :class="'emblem-' + (i ? kindKeys[i - 1] : 'projects')">
              <energy-icon :name="i ? kindKeys[i - 1] : 'projects'" />
            </span>
            <span class="label">{{ item.label }}</span>
            <metric-value :value="item.value" :digits="0" unit="个" />
          </button>
        </section>
        <div v-if="current" class="aux-layer project" :key="currentId" ref="profile" :data-side="pos.side" :style="pos.style" @click.stop>
          <section class="aux-panel" role="dialog" aria-label="项目资料" aria-modal="false">
            <header>
              <img :src="current.img" alt="" />
              <div>
                <h2>项目资料</h2>
                <small>
                  {{ current.city }}
                  <i></i>
                  {{ current.type }}
                </small>
              </div>
              <button ref="dismiss" class="aux-x" aria-label="关闭项目详情" @click="close()"><energy-icon name="close" /></button>
            </header>
            <dl class="profile-data">
              <div v-for="r in profileRows" :key="r[0]">
                <energy-icon :name="r[0]" />
                <dt>{{ r[1] }}</dt>
                <dd>{{ r[2] }}</dd>
              </div>
            </dl>
            <footer v-if="canOpen(current.project)">
              <router-link class="aux-primary" :to="projectRoute(current.project)">
                查看详情
                <energy-icon name="next" />
              </router-link>
            </footer>
          </section>
        </div>
      </template>
      <p role="status" class="status-note" v-if="overviewStatus || (active.length && !filtered.length)">
        {{ overviewStatus || '所选类型暂无陕西省项目' }}
      </p>
    </screen-board>
  </div>
</template>
<script>
import overviewMetrics from '@/data/overviewMetrics'
import { projectTypes } from '@/data/overview.mjs'
import { projectRoute, locate } from './format.mjs'
import { kindKeys } from './icons'
import { anchor, pc, palette, sceneHTML, mountMap } from './scene'
import SummaryGroup from './Summary'
import wind from './art/wind.png'
import farm from './art/farm.png'
import farm2 from './art/farm2.png'
import cell from './art/cell.png'
import ev from './art/ev.png'
import roof from './art/roof.png'
const slots = { 13: [353, 251], '08': [347, 436], '03': [325, 624], '06': [1046, 290], 11: [1043, 488], 12: [1055, 688] }
const order = ['13', '08', '03', '06', '11', '12']
let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
export default {
  components: { SummaryGroup },
  mixins: [overviewMetrics],
  data() {
    const prov = this.$route.name === 'province'
    const active = String(this.$route.query.types || '')
      .split(',')
      .map(Number)
      .filter((i) => Number.isInteger(i) && i > 0 && i <= 5)
    return {
      prov,
      active,
      kindKeys,
      projectTypes,
      palette,
      motion,
      moving: false,
      scene: sceneHTML(prov),
      offset: 0,
      tones: ['cyan', '', 'warn'],
      short: ['分布式', '集中式', '储能', '充电', '风电'],
      currentId: null,
      pos: { style: { visibility: 'hidden' } },
    }
  },
  computed: {
    filterQuery() {
      return this.active.length ? { types: this.active.join(',') } : {}
    },
    countryTo() {
      return this.$router.resolve({ path: '/country', query: this.filterQuery }).route.fullPath
    },
    menu() {
      return [
        { label: '全国总览', path: '/country', query: this.filterQuery },
        ...(this.prov || this.filtered.length ? [{ label: '陕西省项目分布', path: '/province', query: this.filterQuery }] : []),
      ]
    },
    groups() {
      return [this.grossGeneration, this.grossCapacity, this.totalRevenue]
    },
    donut() {
      const total = this.totalItems.value
      let start = 0
      if (!Number(total)) return '#2e506a'
      const parts = this.totalItems.childs.map((row, i) => {
        const a = start
        start += (row.value * 100) / total
        return palette[i] + ' ' + a + '% ' + start + '%'
      })
      return 'conic-gradient(' + parts.join(',') + ')'
    },
    central() {
      const projects = this.projects.filter((p) => p.type === 2)
      const sum = this.runStatus.childs.reduce((s, r) => s + (Number(r.value) || 0), 0)
      return this.runStatus.childs.map((item, i) => {
        const p = projects[i]
        return {
          ...item,
          id: p.id,
          route: this.canOpen(p) ? projectRoute(p) : undefined,
          ratio: sum ? ((Number(item.value) || 0) * 100) / sum : 0,
        }
      })
    },
    flowRows() {
      return this.flows.childs.map((item) => ({
        ...item,
        name: item.label.replace(/（(\d{4}-.+?|含历史抄表)）/, ''),
        time: (item.label.match(/（(\d{4}-.+?|含历史抄表)）/) || [])[1],
        icon: item.label.startsWith('充电桩') ? 'plug' : item.label.startsWith('储能充') ? 'in' : 'out',
      }))
    },
    filtered() {
      return this.projects.filter(
        (p) => (this.prov || String(p.provinceCode) === '610000') && (!this.active.length || this.active.includes(p.type))
      )
    },
    visibleSites() {
      const used = new Set()
      return this.filtered.slice(this.offset * 6, this.offset * 6 + 6).map((project) => {
        const k = project.type - 1,
          type = projectTypes[k] || '其他项目'
        const desired = project.station ? '03' : ['08', '06', '11', '12', '13'][k]
        const slot = desired && !used.has(desired) ? desired : order.find((s) => !used.has(s))
        used.add(slot)
        const [x, y] = slots[slot],
          city = project.city || '陕西省'
        const cityKey = city.replace(/市$/, '')
        const same = desired && { 13: '榆林', '06': '延安', '03': '宝鸡', '08': '西安', 11: '西安', 12: '西安' }[desired] === cityKey
        const point = same ? anchor[desired] : pc[cityKey] || [108.9, 35.5]
        const offline = k === 4 && this.grossGeneration.childs[2]?.value === '未接入'
        return {
          slot,
          project,
          k,
          type,
          city,
          x,
          y,
          point,
          offline,
          img: project.station ? farm2 : [roof, farm, cell, ev, wind][k] || roof,
          primary: k === 1 ? project.projectName : type,
          sub: k === 1 ? type : offline ? '发电量未接入' : project.projectName,
        }
      })
    },
    siteKey() {
      return this.visibleSites.map((s) => [s.project.id, s.slot, s.city, s.k].join(':')).join('|')
    },
    current() {
      return this.visibleSites.find((s) => s.project.id === this.currentId)
    },
    profileRows() {
      const p = this.current.project
      return [
        ['directory', '项目名称', p.projectName],
        ['ops', '负责人', p.headName],
        ['connect', '联系方式', p.contactInfo],
        ['place', '项目地址', p.address || [p.province, p.city, p.area].filter(Boolean).join('') || '—'],
      ].filter((r) => r[2])
    },
  },
  watch: {
    siteKey() {
      if (this.offset * 6 >= this.filtered.length) this.offset = 0
      this.close(false)
      this.$nextTick(() => this.map?.update())
    },
  },
  mounted() {
    this.map = mountMap(this, this.$refs.board.$el)
    if (window.ResizeObserver) this.observer = new ResizeObserver(() => this.place())
  },
  beforeRouteLeave(to, from, next) {
    if (this.moving) return next(false)
    const between = to.name === (this.prov ? 'country' : 'province')
    if (!between || !this.motion || !this.map || document.hidden) return next()
    this.close(false)
    this.moving = true
    this.map.fly().then(
      (ok) => {
        if (!ok) this.moving = false
        next(ok ? undefined : false)
      },
      () => {
        this.moving = false
        next()
      }
    )
  },
  beforeDestroy() {
    this.observer?.disconnect()
    this.map?.destroy()
    this.map = null
  },
  methods: {
    projectRoute,
    canOpen(p) {
      return p.path && (!this.$route.meta.standalone || p.station)
    },
    more() {
      this.offset = (this.offset + 1) % Math.ceil(this.filtered.length / 6)
    },
    filter(i) {
      this.close(false)
      this.offset = 0
      this.active = i ? (this.active.includes(i) ? this.active.filter((k) => k !== i) : [...this.active, i]) : []
    },
    toggle() {
      this.motion = motion = !this.motion
    },
    openProvince() {
      if (!this.moving && this.filtered.length) this.$router.push({ path: '/province', query: this.filterQuery })
    },
    resize(zoom) {
      this.map?.resize(zoom)
      this.place()
    },
    close(focus = true) {
      if (this.currentId === null) return
      this.observer?.disconnect()
      this.currentId = null
      this.anchor = null
      this.$el.querySelectorAll('.lead.selected').forEach((n) => n.classList.remove('selected'))
      if (focus) this.opener?.focus({ preventScroll: true })
      this.opener = null
    },
    select(id, event) {
      const site = this.visibleSites.find((s) => s.project.id === id)
      if (!site || this.moving) return
      const pin = event.target.closest('.station-dot'),
        label = event.target.closest('.placard')
      const kind = pin ? 'pin' : label ? 'label' : 'model'
      if (this.currentId === id && this.anchor?.kind === kind) return this.close()
      this.close(false)
      const root = this.$refs.board.$el,
        origin = root.getBoundingClientRect(),
        scale = 1920 / origin.width
      const rectOf = (node) => {
        const r = node.getBoundingClientRect()
        return {
          left: (r.left - origin.left) * scale,
          right: (r.right - origin.left) * scale,
          top: (r.top - origin.top) * scale,
          bottom: (r.bottom - origin.top) * scale,
        }
      }
      this.opener = root.querySelector('.site[data-page="' + site.slot + '"]')
      const rect = rectOf(pin || label || this.opener.querySelector('img'))
      const pointer = event.detail > 0 && !pin
      const x = pointer ? (event.clientX - origin.left) * scale : (rect.left + rect.right) / 2
      const y = pointer ? (event.clientY - origin.top) * scale : (rect.top + rect.bottom) / 2
      this.anchor = {
        pin,
        kind,
        rect,
        x,
        y,
        bounds: {
          left: 42,
          right: rectOf(root.querySelector('.p-side')).left - 12,
          top: rectOf(root.querySelector('.nav')).bottom + 6,
          bottom: rectOf(root.querySelector('.prov-count')).top - 12,
        },
      }
      this.currentId = id
      this.$nextTick(() => {
        if (!this.$refs.profile) return
        const dot = Array.from(root.querySelectorAll('.station-dot')).find((n) => n.dataset.pin === String(id))
        dot?.parentElement.classList.add('selected')
        this.place()
        this.observer?.observe(this.$refs.profile)
        this.$refs.dismiss.focus({ preventScroll: true })
      })
    },
    place() {
      const n = this.$refs.profile
      if (!n || !this.anchor) return
      this.anchor.width = n.offsetWidth
      this.anchor.height = n.offsetHeight
      this.pos = locate(this.anchor)
    },
    followPin(node, x, y) {
      const a = this.anchor
      if (!a || a.pin !== node) return
      Object.assign(a, { x, y, rect: { left: x - 12, right: x + 12, top: y - 12, bottom: y + 12 } })
      this.pos = locate(a)
    },
  },
}
</script>
