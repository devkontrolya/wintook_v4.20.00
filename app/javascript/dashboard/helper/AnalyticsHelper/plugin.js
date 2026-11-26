import analyticsHelper from '.';

export default {
  // This function is called when the Vue plugin is installed
  install(app) {
    analyticsHelper.init();
    app.config.globalProperties.$analytics = analyticsHelper;
    // Add a shorthand function for the track method on the helper module
    app.config.globalProperties.$track =
      analyticsHelper.track.bind(analyticsHelper);
  },
};
