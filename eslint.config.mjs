import js from '@eslint/js';
export default [
  { ignores: ['.nuxt/**', '.output/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs', '**/*.ts'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        process: 'readonly', console: 'readonly', Buffer: 'readonly', fetch: 'readonly',
        AbortController: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', performance: 'readonly', defineNuxtConfig: 'readonly',
        defineEventHandler: 'readonly', getRouterParam: 'readonly', getQuery: 'readonly',
        setResponseHeader: 'readonly', setResponseStatus: 'readonly'
      }
    },
    rules: { 'no-unused-vars': 'off' }
  }
];
