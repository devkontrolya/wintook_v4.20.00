import NotificationBell from '../NotificationBell.vue';
import { shallowMount } from '@vue/test-utils';
import { createStore } from 'vuex';
import createLegacyI18n from 'shared/helpers/i18n';
import FluentIcon from 'shared/components/FluentIcon/DashboardIcon.vue';

import i18n from 'dashboard/i18n';

const i18nConfig = createLegacyI18n(i18n, 'en');

const $route = {
  name: 'notifications_index',
};

describe('notificationBell', () => {
  const accountId = 1;
  const notificationMetadata = { unreadCount: 19 };
  let store = null;
  let actions = null;
  let modules = null;

  beforeEach(() => {
    actions = {
      showNotification: vi.fn(),
    };
    modules = {
      auth: {
        getters: {
          getCurrentAccountId: () => accountId,
        },
      },
      notifications: {
        getters: {
          'notifications/getMeta': () => notificationMetadata,
        },
      },
    };

    store = createStore({
      actions,
      modules,
    });
  });

  it('it should return unread count 19 ', () => {
    const wrapper = shallowMount(NotificationBell, {
      global: {
        plugins: [store, i18nConfig],
        components: { 'fluent-icon': FluentIcon },
        mocks: {
          $route,
        },
      },
    });
    expect(wrapper.vm.unreadCount).toBe('19');
  });

  it('it should return unread count 99+ ', async () => {
    notificationMetadata.unreadCount = 100;
    const wrapper = shallowMount(NotificationBell, {
      global: {
        plugins: [store, i18nConfig],
        components: { 'fluent-icon': FluentIcon },
        mocks: {
          $route,
        },
      },
    });
    expect(wrapper.vm.unreadCount).toBe('99+');
  });

  it('isNotificationPanelActive', async () => {
    const notificationBell = shallowMount(NotificationBell, {
      global: {
        plugins: [store, i18nConfig],
        components: { 'fluent-icon': FluentIcon },
        mocks: {
          $route,
        },
      },
    });

    expect(notificationBell.vm.isNotificationPanelActive).toBe(true);
  });
});
