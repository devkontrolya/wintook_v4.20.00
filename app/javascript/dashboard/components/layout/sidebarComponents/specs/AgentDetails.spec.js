import AgentDetails from '../AgentDetails.vue';
import { shallowMount } from '@vue/test-utils';
import { createStore } from 'vuex';
import createLegacyI18n from 'shared/helpers/i18n';

import i18n from 'dashboard/i18n';
import Thumbnail from 'dashboard/components/widgets/Thumbnail.vue';
import WootButton from 'dashboard/components/ui/WootButton.vue';
// v-tooltip lo da FloatingVue, registrado globalmente en vitest.setup.js.
const globalComponents = {
  thumbnail: Thumbnail,
  'woot-button': WootButton,
};

const i18nConfig = createLegacyI18n(i18n, 'en');

describe('agentDetails', () => {
  const currentUser = {
    name: 'Neymar Junior',
    avatar_url: '',
    availability_status: 'online',
  };
  const currentRole = 'agent';
  let store = null;
  let actions = null;
  let modules = null;
  let agentDetails = null;

  beforeEach(() => {
    actions = {};

    modules = {
      auth: {
        getters: {
          getCurrentUser: () => currentUser,
          getCurrentRole: () => currentRole,
          getCurrentUserAvailability: () => currentUser.availability_status,
        },
      },
    };

    store = createStore({
      actions,
      modules,
    });

    agentDetails = shallowMount(AgentDetails, {
      global: {
        plugins: [store, i18nConfig],
        components: globalComponents,
        // test-utils 1 pintaba el slot por defecto de los stubs de shallowMount.
        renderStubDefaultSlot: true,
      },
    });
  });

  it(' the agent status', () => {
    expect(agentDetails.findComponent(Thumbnail).props('status')).toBe(
      'online'
    );
  });

  it('agent thumbnail exists', () => {
    const thumbnailComponent = agentDetails.findComponent(Thumbnail);
    expect(thumbnailComponent.exists()).toBe(true);
  });
});
