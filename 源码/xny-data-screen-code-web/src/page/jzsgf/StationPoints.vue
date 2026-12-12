<template>
<div v-if="open" class="points-backdrop" @click.self="closePoints">
        <section class="points-panel" role="dialog" aria-modal="true" aria-label="现场点位" @keydown.esc="closePoints">
          <header><h2>现场点位</h2><button type="button" ref="closePoints" @click="closePoints">关闭</button></header>
          <nav aria-label="采集通道">
            <button v-for="s in sources" :key="s.id" type="button" :aria-pressed="s.id === selectedSource" @click="selectedSource = s.id">{{ s.label }} · {{ s.id }}</button>
          </nav>
          <template v-if="currentSource">
            <p>{{ currentSource.status }}<span v-if="currentSource.at"> · 平台接收 {{ currentSource.at }}（北京时间）</span></p>
            <p v-if="currentSource.fullAt">最近一次快照 {{ currentSource.fullCount }} 点 · {{ currentSource.fullAt }}</p>
            <table><thead><tr><th>点号</th><th>遥测点名</th><th>采集原值</th></tr></thead>
              <tbody><tr v-for="point in currentSource.points" :key="point.address"><td>{{ point.address }}</td><td>{{ point.name }}</td><td>{{ point.value }}</td></tr></tbody>
            </table>
          </template>
        </section>
      </div>
</template>
<script>
export default {
  props: { sources: Array, open: Boolean },
  data() { return { selectedSource: '1003' } },
  computed: { currentSource() { return this.sources.find(s => s.id === this.selectedSource) } },
  watch: { open(value) { if (value) this.$nextTick(() => this.$refs.closePoints?.focus()) } },
  methods: { closePoints() { this.$emit('close') } },
}
</script>
<style lang="scss" scoped>
button { cursor: pointer; color: #d7f4ff; background: #10324a; border: 1px solid #477f99; border-radius: 3px; padding: 5px 12px; font-size: 16px; }
  .points-backdrop { position: fixed; inset: 0; z-index: 2025; background: rgba(0,10,20,.75); display: grid; place-items: center; }
  .points-panel { color: #e4f4ff; background: #0b2235; border: 1px solid #477f99; border-radius: 4px; width: 650px; max-height: 88%; overflow-y: auto; padding: 22px 28px; font-size: 16px; }
  .points-panel header, .points-panel nav { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
  .points-panel header { justify-content: space-between; }
  .points-panel nav { flex-wrap: wrap; }
  .points-panel h2 { font-size: 25px; }
  .points-panel button[aria-pressed="true"] { background: #146681; border-color: #8cdef4; }
  .points-panel p { margin: 6px 0; color: #a9c6d8; }
  .points-panel table { width: 100%; border-collapse: collapse; margin-top: 10px; font-variant-numeric: tabular-nums; }
  .points-panel td, .points-panel th { padding: 5px 8px; border-bottom: 1px solid #294455; text-align: left; }
  .points-panel td:last-child, .points-panel th:last-child { text-align: right; }
</style>
