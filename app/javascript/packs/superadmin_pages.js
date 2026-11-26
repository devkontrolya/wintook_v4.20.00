import '../shared/helpers/compatSetup';
import 'chart.js';
import { createApp, defineAsyncComponent, h } from 'vue';
import VueDOMPurifyHTML from 'vue-dompurify-html';

const PlaygroundIndex = defineAsyncComponent(() =>
  import('../superadmin_pages/views/playground/Index.vue')
);

const ComponentMapping = {
  PlaygroundIndex: PlaygroundIndex,
};

const renderComponent = (componentName, props) => {
  // Como $mount de Vue 2: el componente reemplaza a #app.
  const target = document.getElementById('app');
  const app = createApp({
    render: () => h(ComponentMapping[componentName], { componentData: props }),
  });
  app.use(VueDOMPurifyHTML);
  app.mount(target);
  target.replaceWith(...target.childNodes);
};

document.addEventListener('DOMContentLoaded', () => {
  const element = document.getElementById('app');
  if (element) {
    const componentName = element.dataset.componentName;
    const props = JSON.parse(element.dataset.props);
    renderComponent(componentName, props);
  }
});
