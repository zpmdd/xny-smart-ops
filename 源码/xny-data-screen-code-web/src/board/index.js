import Vue from 'vue'
import EnergyIcon from './icons'
import Reading from './Reading'
import Board from './Board'
import Card from './Card'
import './board.css'
import './live.css'
Vue.component('EnergyIcon', EnergyIcon)
Vue.component('MetricValue', Reading)
Vue.component('ScreenBoard', Board)
Vue.component('MetricCard', Card)
import Trend from './Trend'
import Metrics from './Metrics'
import Production from './Production'
import Status from './StatusPanel'
Vue.component('MetricTrend', Trend)
Vue.component('MetricRows', Metrics)
Vue.component('ProductionGrid', Production)
Vue.component('StatusPanel', Status)
