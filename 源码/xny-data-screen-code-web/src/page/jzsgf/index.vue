<template>
  <div class="jzsgf-detail">
    <Side :sideList="sideList" :projectName="projectName" :slideActive="slideActive"
      :standalone="standalone" :backTo="weijiazhuang ? '/province' : ''" />
    <router-view :key="$route.path"></router-view>
  </div>
</template>
<script>
const Side = () => import('@/components/Side')
export default {
  components: { Side },
  props: { weijiazhuang: Boolean },
  computed: {
    projectName() { return this.weijiazhuang ? '韦家庄光伏电站' : this.$route.query.projectName },
    standalone() { return this.$route.matched.some(record => record.meta.standalone) },
    sideList() {
      const root = this.weijiazhuang ? '/weijiazhuang' : '/jzsgf'
      return [
        { label: '全局总览', path: this.weijiazhuang ? root : root + '/pvGlobalOverview' },
        { label: '逆变器监测', path: root + '/inverterMonitoring' },
      ]
    },
    slideActive() { return this.sideList.findIndex(item => item.path === this.$route.path) },
  },
}
</script>
<style lang="scss" scoped>
.jzsgf-detail { height: 100%; }
</style>
