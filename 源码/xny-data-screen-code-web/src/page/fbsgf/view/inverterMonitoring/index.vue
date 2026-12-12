<script>
import Inverters from '@/board/Inverters'
export default { ...Inverters, name: 'pvInverterMonitoring', props: { ...Inverters.props, distributed: { type: Boolean, default: true } } }
</script>
