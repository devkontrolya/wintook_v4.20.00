import AvailabilityStatus from '../AvailabilityStatus.vue';
import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import createLegacyI18n from 'shared/helpers/i18n';

import WootButton from 'dashboard/components/ui/WootButton.vue';
import WootDropdownItem from 'shared/components/ui/dropdown/DropdownItem.vue';
import WootDropdownMenu from 'shared/components/ui/dropdown/DropdownMenu.vue';
import WootDropdownHeader from 'shared/components/ui/dropdown/DropdownHeader.vue';
import WootDropdownDivider from 'shared/components/ui/dropdown/DropdownDivider.vue';
import FluentIcon from 'shared/components/FluentIcon/DashboardIcon.vue';

import i18n from 'dashboard/i18n';

// v-tooltip lo da FloatingVue, registrado globalmente en vitest.setup.js.
const globalComponents = {
  'woot-button': WootButton,
  'woot-dropdown-header': WootDropdownHeader,
  'woot-dropdown-menu': WootDropdownMenu,
  'woot-dropdown-divider': WootDropdownDivider,
  'woot-dropdown-item': WootDropdownItem,
  'fluent-icon': FluentIcon,
};

const i18nConfig = createLegacyI18n(i18n, 'en');

describe('AvailabilityStatus', () => {
  const currentAvailability = 'online';
  const currentAccountId = '1';
  const currentUserAutoOffline = false;
  let store = null;
  let actions = null;
  let modules = null;
  let availabilityStatus = null;

  beforeEach(() => {
    actions = {
      updateAvailability: vi.fn(() => {
        return Promise.resolve();
      }),
    };

    modules = {
      auth: {
        getters: {
          getCurrentUserAvailability: () => currentAvailability,
          getCurrentAccountId: () => currentAccountId,
          getCurrentUserAutoOffline: () => currentUserAutoOffline,
        },
      },
    };

    store = createStore({ actions, modules });

    availabilityStatus = mount(AvailabilityStatus, {
      global: {
        plugins: [store, i18nConfig],
        components: globalComponents,
        stubs: { WootSwitch: { template: '<button />' } },
      },
    });
  });

  it('dispatches an action when user changes status', async () => {
    await availabilityStatus;
    await availabilityStatus
      .findAll('.status-change--dropdown-button')[2]
      .trigger('click');

    expect(actions.updateAvailability).toBeCalledWith(expect.any(Object), {
      availability: 'offline',
      account_id: currentAccountId,
    });
  });
});
