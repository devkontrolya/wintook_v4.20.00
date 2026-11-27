import { shallowMount } from '@vue/test-utils';
import SidemenuIcon from '../SidemenuIcon.vue';

describe('SidemenuIcon', () => {
  test('matches snapshot', () => {
    const WootButton = { template: '<button><slot /></button>' };
    const wrapper = shallowMount(SidemenuIcon, {
      global: {
        components: { WootButton },
        stubs: { WootButton },
      },
    });
    expect(wrapper.vm).toBeTruthy();
    expect(wrapper.element).toMatchSnapshot();
  });
});
