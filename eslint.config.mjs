import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'studio-workspace/**/*', 'src/**/*', 'server.ts', 'server/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
