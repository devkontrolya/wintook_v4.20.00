// src/store.js

import Vuex from 'vuex';

const store = new Vuex.Store({
  state: {
    message: 'Hello, World!',
  },
  mutations: {
    setMessage(state, payload) {
      state.message = payload;
    },
  },
  actions: {
    updateMessage({ commit }, newMessage) {
      commit('setMessage', newMessage);
    },
  },
  getters: {
    getMessage: state => state.message,
  },
});

export default store;
