import { createApp } from 'vue';
import plugin from '../plugin';
import analyticsHelper from '../index';

vi.spyOn(analyticsHelper, 'init');
vi.spyOn(analyticsHelper, 'track');

// Vue 3: no hay Vue.use/Vue.prototype globales; el plugin se instala en una
// app (app.use, como Vue.use, no lo reinstala) y expone globalProperties.
const app = createApp({});
const globals = app.config.globalProperties;

describe('Vue Analytics Plugin', () => {
  beforeEach(() => {
    app.use(plugin);
  });

  it('should call the init method on analyticsHelper once during plugin installation', () => {
    expect(analyticsHelper.init).toHaveBeenCalledTimes(1);
  });

  it('should add the analyticsHelper to the Vue prototype as $analytics', () => {
    expect(globals.$analytics).toBe(analyticsHelper);
  });

  it('should add a track method to the Vue prototype as $track', () => {
    expect(typeof globals.$track).toBe('function');
    globals.$track('eventName');
    expect(analyticsHelper.track)
      .toHaveBeenCalledTimes(1)
      .toHaveBeenCalledWith('eventName');
  });

  it('should call the track method on analyticsHelper with the correct event name when $track is called', () => {
    const eventName = 'testEvent';
    globals.$track(eventName);
    expect(analyticsHelper.track)
      .toHaveBeenCalledTimes(1)
      .toHaveBeenCalledWith(eventName);
  });
});
