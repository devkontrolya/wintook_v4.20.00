import { Fragment, cloneVNode, h, resolveComponent } from 'vue';

export default {
  name: 'WootTabs',
  // TabsItem emite 'change' desde aquí (this.$parent.$emit)
  emits: ['change'],
  props: {
    index: {
      type: Number,
      default: 0,
    },
    border: {
      type: Boolean,
      default: true,
    },
  },
  data() {
    return { hasScroll: false };
  },
  created() {
    window.addEventListener('resize', this.computeScrollWidth);
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.computeScrollWidth);
  },
  mounted() {
    this.computeScrollWidth();
  },
  methods: {
    computeScrollWidth() {
      const tabElement = this.$el.getElementsByClassName('tabs')[0];
      this.hasScroll = tabElement.scrollWidth > tabElement.clientWidth;
    },
    onScrollClick(direction) {
      const tabElement = this.$el.getElementsByClassName('tabs')[0];
      let scrollPosition = tabElement.scrollLeft;
      if (direction === 'left') {
        scrollPosition -= 100;
      } else {
        scrollPosition += 100;
      }
      tabElement.scrollTo({
        top: 0,
        left: scrollPosition,
        behavior: 'smooth',
      });
    },
    createScrollButton(direction) {
      if (!this.hasScroll) {
        return false;
      }
      return h(
        'button',
        {
          class: 'tabs--scroll-button button clear secondary button--only-icon',
          onClick: () => this.onScrollClick(direction),
        },
        [
          h(resolveComponent('fluent-icon'), {
            icon: `chevron-${direction}`,
            size: 16,
          }),
        ]
      );
    },
  },
  render() {
    // Vue 3: el slot es una función y un v-for llega como Fragment; los
    // woot-tabs-item se reconocen por el nombre del componente y reciben su
    // índice clonando el vnode (antes se mutaba componentOptions.propsData).
    const slot = this.$slots.default;
    const nodes = (typeof slot === 'function' ? slot() : slot) || [];
    const flat = [];
    const walk = list =>
      list.forEach(node => {
        if (!node) return;
        if (Array.isArray(node)) walk(node);
        else if (node.type === Fragment && Array.isArray(node.children))
          walk(node.children);
        else flat.push(node);
      });
    walk(nodes);
    const Tabs = flat
      .filter(node => node.type && node.type.name === 'WootTabsItem')
      .map((node, index) => cloneVNode(node, { index }));
    const leftButton = this.createScrollButton('left');
    const rightButton = this.createScrollButton('right');
    return (
      <div
        class={{
          'tabs--container--with-border': this.border,
          'tabs--container': true,
        }}
      >
        {leftButton}
        <ul class={{ tabs: true, 'tabs--with-scroll': this.hasScroll }}>
          {Tabs}
        </ul>
        {rightButton}
      </div>
    );
  },
};
