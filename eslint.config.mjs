import coreWebVitals from 'eslint-config-next/core-web-vitals';

export default [
  ...coreWebVitals,
  {
    rules: {
      'react/no-unescaped-entities': 'off',
      '@next/next/no-img-element': 'off',
      // New in the React 19 lint set. The flagged code reads localStorage after hydration, which needs an effect.
      // shortcut: warn-only; move these to useSyncExternalStore when the settings code is next touched.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
];
