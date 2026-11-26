<script>
// <highlightjs> como el plugin de Vue de highlight.js 10 (solo Vue 2): misma
// lógica (idioma indicado o autodetección) y mismo HTML <pre><code class="hljs">.
import hljs from 'highlight.js';

const escapeHTML = value =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

export default {
  name: 'Highlightjs',
  props: {
    language: { type: String, default: '' },
    code: { type: String, default: '' },
    autodetect: { type: [Boolean, String], default: undefined },
  },
  computed: {
    autoDetect() {
      return (
        !this.language || this.autodetect === '' || this.autodetect === true
      );
    },
    result() {
      if (!this.autoDetect && !hljs.getLanguage(this.language)) {
        // eslint-disable-next-line no-console
        console.warn(
          `The language "${this.language}" you specified could not be found.`
        );
        return { unknown: true, value: escapeHTML(this.code) };
      }
      if (this.autoDetect) {
        const auto = hljs.highlightAuto(this.code);
        return { language: auto.language, value: auto.value };
      }
      const highlighted = hljs.highlight(this.language, this.code, true);
      return { language: this.language, value: highlighted.value };
    },
    className() {
      return this.result.unknown ? '' : `hljs ${this.result.language}`;
    },
  },
};
</script>

<template>
  <pre><code :class="className" v-html="result.value" /></pre>
</template>
