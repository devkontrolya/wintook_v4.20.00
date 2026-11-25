// Sustituto local de vue-chartjs 3.5 (solo funcionaba con Vue 2) con la misma
// API y el mismo DOM (<div><canvas/></div>), sobre la misma Chart.js 2.9: las
// gráficas se dibujan igual que antes. Los componentes de esta carpeta hacen
// `extends: Bar` y llaman a this.renderChart(data, options) como antes.
import Chart from 'chart.js';
import { h, markRaw } from 'vue';

export function generateChart(chartId, chartType) {
  return {
    compatConfig: { MODE: 3 },
    props: {
      chartId: { default: chartId, type: String },
      width: { default: 400, type: Number },
      height: { default: 400, type: Number },
      cssClasses: { type: String, default: '' },
      styles: { type: Object },
      plugins: { type: Array, default: () => [] },
    },
    created() {
      // Fuera de data(): la instancia de Chart.js no debe ser reactiva.
      this.chartInstance = null;
      this.chartPlugins = [...this.plugins];
    },
    methods: {
      addPlugin(plugin) {
        this.chartPlugins.push(plugin);
      },
      generateLegend() {
        return this.chartInstance
          ? this.chartInstance.generateLegend()
          : undefined;
      },
      renderChart(data, options) {
        if (this.chartInstance) this.chartInstance.destroy();
        this.chartInstance = markRaw(
          new Chart(this.$refs.canvas.getContext('2d'), {
            type: chartType,
            data,
            options,
            plugins: this.chartPlugins,
          })
        );
      },
    },
    beforeUnmount() {
      if (this.chartInstance) this.chartInstance.destroy();
    },
    render() {
      return h('div', { style: this.styles, class: this.cssClasses }, [
        h('canvas', {
          id: this.chartId,
          width: this.width,
          height: this.height,
          ref: 'canvas',
        }),
      ]);
    },
  };
}

export const Bar = generateChart('bar-chart', 'bar');
export const HorizontalBar = generateChart(
  'horizontalbar-chart',
  'horizontalBar'
);
export const Doughnut = generateChart('doughnut-chart', 'doughnut');
