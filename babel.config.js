/* eslint-disable global-require */
const plugins = () => [
  require('babel-plugin-macros'),
  require('@babel/plugin-proposal-nullish-coalescing-operator'),
  [
    require('@babel/plugin-proposal-class-properties').default,
    {
      loose: true,
    },
  ],
  // Solo sintaxis JSX: Babel lo usa hoy únicamente el parser de ESLint (el JSX
  // de Vue 3 lo compila @vitejs/plugin-vue-jsx).
  require('@babel/plugin-syntax-jsx').default,
];

module.exports = api => {
  const validEnv = ['development', 'test', 'production'];
  const currentEnv = api.env();

  if (!validEnv.includes(currentEnv)) {
    throw new Error(
      `${
        'Please specify a valid `NODE_ENV` or ' +
        '`BABEL_ENV` environment variables. Valid values are "development", ' +
        '"test", and "production". Instead, received: '
      }${JSON.stringify(currentEnv)}.`
    );
  }

  return {
    presets: [
      [
        require('@babel/preset-env').default,
        {
          useBuiltIns: 'usage',
          corejs: 3,
          targets: '> 0.25%, not dead',
        },
      ],
    ],
    plugins: plugins(),
  };
};
