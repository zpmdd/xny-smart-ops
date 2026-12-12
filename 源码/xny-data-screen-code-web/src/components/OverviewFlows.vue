<template>
  <section v-if="data.childs.length" class="overview-flows" :aria-label="data.label">
    <TextTittle :label="data.label" />
    <dl>
      <div v-for="row in data.childs" :key="row.label">
        <dt>{{ row.label }}</dt><dd>{{ row.value }}</dd>
      </div>
    </dl>
  </section>
</template>
<script>
export default { props: { data: { type: Object, required: true } } }
</script>
<style lang="scss" scoped>
.overview-flows {
  width: 360px;
  .title-comtainer { width: 100%; padding-left: 67px; margin: 0; }
  dl {
    margin: 4px 0 0 14px;
    padding: 0 14px;
    background: linear-gradient(90deg, rgba(8, 22, 44, .82), rgba(8, 22, 44, .38));
    border-left: 2px solid #3478a9;
  }
  dl > div { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 5px 0; }
  dt { color: #d7eafa; font-size: 16px; }
  dd { margin: 0; color: #8cdaff; font-size: 22px; font-weight: bold; font-variant-numeric: tabular-nums; }
}
</style>
