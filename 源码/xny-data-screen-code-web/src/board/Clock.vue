<template>
  <div class="clock">
    <span>{{ date.formatDate.replace(/[ -]/g, '.') }}&emsp;{{ date.formatWeek }}</span>
    <time>{{ date.formatTime }}</time>
  </div>
</template>
<script>
import { formatDate } from '@/utils/format'
export default {
  data: () => ({ date: formatDate() }),
  mounted() {
    this.clock = setInterval(() => {
      this.date = formatDate()
    }, 1000)
  },
  beforeDestroy() {
    clearInterval(this.clock)
  },
}
</script>
