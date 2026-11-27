import DateSeparator from '../DateSeparator.vue';
import { shallowMount } from '@vue/test-utils';
import { createStore } from 'vuex';

describe('dateSeparator', () => {
  let store = null;
  let actions = null;
  let modules = null;
  let dateSeparator = null;

  beforeEach(() => {
    actions = {};

    modules = {
      auth: {
        getters: {
          'appConfig/darkMode': () => 'light',
        },
      },
    };
    store = createStore({
      actions,
      modules,
    });

    dateSeparator = shallowMount(DateSeparator, {
      props: { date: 'Nov 18, 2019' },
      global: {
        plugins: [store],
        mocks: { $t: msg => msg },
      },
    });
  });

  it('date separator snapshot', () => {
    expect(dateSeparator.vm).toBeTruthy();
    expect(dateSeparator.element).toMatchSnapshot();
  });
});
