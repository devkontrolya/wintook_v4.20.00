import { shallowMount } from '@vue/test-utils';
import ReportMetricCard from '../ReportMetricCard.vue';

// v-tooltip (Vue 2) se reemplazó por FloatingVue, registrado globalmente en
// vitest.setup.js; su directiva marca el elemento con 'v-popper--has-tooltip'.

describe('ReportMetricCard.vue', () => {
  it('renders props correctly', () => {
    const label = 'Total Responses';
    const value = '100';
    const infoText = 'Total number of responses';
    const wrapper = shallowMount(ReportMetricCard, {
      props: { label, value, infoText },
      global: { stubs: ['fluent-icon'] },
    });

    expect(wrapper.find({ ref: 'reportMetricLabel' }).text()).toMatch(label);
    expect(wrapper.find({ ref: 'reportMetricValue' }).text()).toMatch(value);
    // En VTU 2, find({ ref }) sobre un componente (stub) va con findComponent.
    expect(
      wrapper.findComponent({ ref: 'reportMetricInfo' }).classes()
    ).toContain('v-popper--has-tooltip');
  });

  it('adds disabled class when disabled prop is true', () => {
    const wrapper = shallowMount(ReportMetricCard, {
      props: { label: '', value: '', infoText: '', disabled: true },
      global: { stubs: ['fluent-icon'] },
    });

    expect(wrapper.classes().join(' ')).toContain(
      'grayscale pointer-events-none opacity-30'
    );
  });

  it('does not add disabled class when disabled prop is false', () => {
    const wrapper = shallowMount(ReportMetricCard, {
      props: { label: '', value: '', infoText: '', disabled: false },
      global: { stubs: ['fluent-icon'] },
    });

    expect(
      wrapper.find({ ref: 'reportMetricContainer' }).classes().join(' ')
    ).not.toContain('grayscale pointer-events-none opacity-30');
  });
});
