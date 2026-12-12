<template>
  <metric-card :label="group.label" :unit="prov ? '' : group.unit" :class="{ splitH: prov }">
    <metric-value v-if="prov" slot="total" :value="group.value" :unit="group.unit" :class="tone" />
    <metric-value v-if="!prov" :value="group.value" class="jumbo" :class="tone" />
    <div :class="prov ? 'split' : 'breakdown'">
      <div v-for="(item, i) in group.childs" :key="item.label" :class="{ mline: !prov }">
        <component :is="prov ? 'p' : 'span'">
          <energy-icon :name="['roof', 'solar', 'wind'][i]" class="type-icon" />
          {{ item.label }}
        </component>
        <metric-value :value="item.value" />
      </div>
    </div>
  </metric-card>
</template>
<script>
export default { props: { group: Object, prov: Boolean, tone: String } }
</script>
