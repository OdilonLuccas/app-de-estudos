// Regras de estilo e erros comuns. Rode com: npm run verificar
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['web/pdf/', 'docs/', 'dist/', 'desenho/', 'android/'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: { ...globals.browser, ...globals.node, Android: 'readonly' } },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'one-var': ['error', 'never'],
      'prefer-const': ['error', { destructuring: 'all' }],
      'no-shadow': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
    },
  },
  // Nos testes, repetir um nome curto dentro de um passo não atrapalha.
  { files: ['testes/**', 'ferramentas/**'], rules: { 'no-shadow': 'off' } },
];
