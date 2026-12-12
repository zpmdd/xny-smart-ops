<template>
  <div>
    <screen-board page="08" :project="$route.query.projectName || '分布式光伏'">
      <div class="photo campusphoto"><img src="@/assets/img/fbsgf/bg_sp018.png" alt="" /></div>
      <p v-if="message" class="notice" role="status">{{ message }}</p>
      <main class="stage campus">
        <div class="stack">
          <metric-card class="energycard" label="数据一览">
            <production-grid
              :energy="overview.filter((r) => /发电/.test(r.label))"
              :income="overview.filter((r) => /收益/.test(r.label))"
            />
            <metric-rows class="caps" :items="d.otherStatistics?.childs" />
          </metric-card>
          <status-panel :group="d.devOpsData" />
          <status-panel kind="benefit" :group="d.socialBenefit" />
        </div>
        <div class="devices">
          <button
            v-for="(device, i) in devices.slice(0, 8)"
            type="button"
            class="roof-pin"
            :key="i"
            :aria-label="device.deviceName"
            :title="device.deviceName"
            :aria-pressed="String(active === i)"
            @click="active = i"
            :style="{ left: pins[i][0] - 491 + 'px', top: pins[i][1] - 152 + 'px' }"
          >
            {{ i + 1 }}#
          </button>
          <div class="campusTools">
            <router-link class="btn" :to="{ path: '/fbsgf/clear', query: $route.query }">
              <energy-icon name="robot" />
              清洗设备
            </router-link>
            <router-link v-if="menuIds.includes('10300')" class="btn" to="/cnxm/deviceMonitor">
              <energy-icon name="storage" />
              储能项目
            </router-link>
            <router-link v-if="menuIds.includes('10400')" class="btn" to="/cdxm/chargingStation">
              <energy-icon name="plug" />
              充电项目
            </router-link>
            <button class="btn" @click="camera.open()">
              <energy-icon name="video" />
              智能监控
            </button>
            <button class="btn" @click="exportCameraLog">
              <energy-icon name="export" />
              导出监控日志
            </button>
          </div>
          <div class="deviceDetail card" aria-live="polite" v-if="device">
            <div class="d-id">
              <small>
                <energy-icon name="inverter" />
                已选设备
              </small>
              <b v-if="devices.length <= 8">{{ device.deviceName }}</b>
              <select v-else v-model.number="active" aria-label="选择设备">
                <option v-for="(item, i) in devices" :value="i" :key="i">{{ item.deviceName }}</option>
              </select>
            </div>
            <metric-rows horizontal :items="device.otherData?.childs" :scope="device.deviceName" />
            <router-link class="btn" :to="{ path: '/fbsgf/inverterMonitoring', query: $route.query }">
              监测详情
              <energy-icon name="next" />
            </router-link>
          </div>
        </div>
        <div class="stack">
          <metric-trend :data="d.chartList?.[0]" title="总有功功率" />
          <metric-trend :data="d.chartList?.[1]" title="日发电量" bar />
          <status-panel kind="weather" :group="d.envDataToday" />
        </div>
      </main>
    </screen-board>
    <Dialog :visible="!!cameraId" @close="camera.close()">
      <div class="video-content" role="dialog" aria-label="智能监控" @keydown.esc="camera.close()">
        <button class="close-icon" type="button" aria-label="关闭监控" @click="camera.close()">×</button>
        <div class="camera-toolbar">
          <span role="status">{{ cameraStatus }}</span>
          <button @click="exportCameraLog">导出监控日志</button>
        </div>
        <div class="camera-player" :id="cameraId"></div>
      </div>
    </Dialog>
  </div>
</template>
<script>
import feed from '@/board/feed'
import { pvGlobalOverview, getPlayInfo } from '@/api/fbsgf'
import Dialog from '@/components/Dialog'
import { saveAs } from 'file-saver'
import { cameraPreview, cameraLogText } from '@/utils/cameraPreview.mjs'
const videoSdks = require.context('@/static', false, /^\.\/ezuikit\.js$/)
export default {
  components: { Dialog },
  mixins: [feed(pvGlobalOverview)],
  data: () => ({
    active: 0,
    cameraId: '',
    cameraStatus: '',
    pins: [
      [590, 381],
      [1016, 267],
      [928, 695],
      [844, 650],
      [768, 737],
      [691, 688],
      [633, 635],
      [1255, 554],
    ],
  }),
  computed: {
    overview() {
      return this.d.dataView?.childs || []
    },
    devices() {
      return this.d.deviceList || []
    },
    device() {
      return this.devices[this.active]
    },
    menuIds() {
      return this.$store.state.user.menuIds || []
    },
  },
  created() {
    this.camera = cameraPreview({
      getInfo: getPlayInfo,
      nextTick: () => this.$nextTick(),
      createPlayer: (options) => {
        if (!videoSdks.keys().includes('./ezuikit.js')) throw new Error('缺少视频 SDK')
        const sdk = videoSdks('./ezuikit.js')
        return new (sdk.default || sdk).EZUIKitPlayer(options)
      },
      show: (id) => {
        this.cameraId = id
      },
      status: (message) => {
        this.cameraStatus = message
      },
    })
    window.addEventListener('pagehide', this.camera.close)
  },
  beforeRouteLeave(to, from, next) {
    this.camera.close().then(() => next())
  },
  beforeDestroy() {
    window.removeEventListener('pagehide', this.camera.close)
    this.camera.close()
  },
  methods: {
    afterFeed() {
      if (!this.device) this.active = 0
    },
    exportCameraLog() {
      saveAs(new Blob([cameraLogText()], { type: 'application/json;charset=utf-8' }), '智能监控日志-' + Date.now() + '.json')
    },
  },
}
</script>
<style lang="scss" scoped>
.video-content {
  width: 835px;
  min-height: 496px;
  background: linear-gradient(130deg, #103859, #061f32);
  color: #e3f8ff;
  box-sizing: border-box;
  border: 1px solid #55bddf;
  padding: 12px 38px 32px;
  border-radius: 6px;
  .camera-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 704px;
    height: 50px;
    font-size: 17px;
  }
  button {
    background: transparent;
    color: #82defb;
    cursor: pointer;
  }
  .camera-player {
    width: 755px;
    height: 410px;
  }
  .close-icon {
    position: absolute;
    right: 19px;
    top: 14px;
    font-size: 30px;
  }
}
</style>
