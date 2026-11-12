import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

/**
 * Minimal flat config: Next's recommended rules with Core Web Vitals and TypeScript.
 * The React Compiler checks that eslint-config-next 16 adds (set-state-in-effect, refs, immutability, purity,
 * preserve-manual-memoization) and no-explicit-any flag long-standing patterns (data-loading effects, the voice
 * input's browser-API handles). They stay visible as warnings; tighten them to errors as those areas are reworked.
 */
const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'backend/**', 'docs/**'] },
];

export default config;
