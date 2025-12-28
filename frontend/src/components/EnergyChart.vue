<template>
  <div class="chart-container">
    <Line :data="chartData" :options="chartOptions" />
  </div>
</template>

<script>
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { Line } from 'vue-chartjs'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

export default {
  name: 'EnergyChart',
  components: { Line },
  props: {
    history: {
      type: Array,
      default: () => []
    }
  },
  computed: {
    chartData() {
      return {
        // Format timestamp to "HH:mm:ss" (e.g., 14:30:05)
        labels: this.history.map(h => {
          const date = new Date(h.date);
          return date.toLocaleTimeString(); 
        }),
        datasets: [
          {
            label: 'Real-Time Generation (kWh)', // Renamed for clarity
            backgroundColor: '#42b983',
            borderColor: '#42b983',
            data: this.history.map(h => h.total)
          }
        ]
      }
    },
    chartOptions() {
      return {
        responsive: true,
        maintainAspectRatio: false
      }
    }
  }
}
</script>

<style scoped>
.chart-container {
  height: 300px;
  width: 100%;
}
</style>