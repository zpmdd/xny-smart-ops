<template>
  <screen-board page="14" :project="$route.query.projectName || '风电项目'">
    <span slot="tools" class="chip warn">模拟明细 · 不用于现场判断</span>
    <p v-if="message" class="notice">{{ message }}</p>
    <main class="stage windgrid">
      <div class="card"><metric-rows horizontal :items="d.topInfo?.childs" /></div>
      <div class="fanGrid">
        <article v-for="(fan, i) in fans" :key="i" class="card fan" :class="{ 'demo-fault': fan.fault }">
          <div>
            <b>
              {{ fan.number }}
              <small>号风机</small>
            </b>
            <img src="@/board/art/turbine.png" alt="" />
          </div>
          <div>
            <p>
              <span class="chip" :class="{ warn: fan.fault }">
                <energy-icon v-if="fan.fault" name="warning" />
                模拟{{ fan.status }}
              </span>
            </p>
            <metric-rows :items="fan.rows" />
          </div>
        </article>
      </div>
    </main>
  </screen-board>
</template>
<script>
import { blowerMonitor } from '@/api/fdxm'
import feed from '@/board/feed'
export default {
  mixins: [feed(blowerMonitor, 0)],
  computed: {
    fans() {
      return (this.d.blowerInfo?.childs || []).map((f) => {
        const list = f.childs || [],
          status = list[0]?.value || '暂无状态'
        return {
          fault: status === '故障',
          number: String(list[1]?.value || '—')
            .replace('#', '')
            .padStart(2, '0'),
          status,
          rows: list.slice(2),
        }
      })
    },
  },
}
</script>
