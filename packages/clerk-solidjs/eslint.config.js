import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import pluginJs from '@eslint/js';
import solid from 'eslint-plugin-solid/configs/typescript';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'dist/**', 'src/vendor/**']
  },
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  // A disable comment or inline config that no longer does anything fails lint.
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
      reportUnusedInlineConfigs: 'error'
    }
  },
  // Every disable comment names its rules and says why after `--`.
  {
    plugins: { '@eslint-community/eslint-comments': eslintComments },
    rules: {
      '@eslint-community/eslint-comments/require-description': 'error',
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
      '@eslint-community/eslint-comments/no-duplicate-disable': 'error',
      '@eslint-community/eslint-comments/no-unused-enable': 'error',
      '@eslint-community/eslint-comments/no-aggregating-enable': 'error',
      '@eslint-community/eslint-comments/disable-enable-pair': [
        'error',
        { allowWholeFile: true }
      ]
    }
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.{ts,tsx}'], ...solid },
  // Rules beyond the preset: Solid 2 APIs, SSR state, DOM attributes and
  // dead signals; and the preset's warnings as errors. `version: 2` gives the
  // version-aware rules (reactivity, imports, event-handlers, jsx-no-undef,
  // no-unknown-namespaces) Solid 2 semantics.
  {
    files: ['**/*.{ts,tsx}'],
    settings: { solid: { version: 2 } },
    rules: {
      'solid/removed-api': 'error',
      'solid/no-single-arg-create-effect': 'error',
      'solid/prefer-structured-class': 'error',
      'solid/no-restated-default-options': 'error',
      'solid/prefer-onSettled-for-side-effects': 'error',
      'solid/no-module-scope-reactive-primitive': 'error',
      'solid/no-accessor-as-prop': 'error',
      'solid/no-array-handlers': 'error',
      'solid/no-boolean-enumerated-attribute': 'error',
      'solid/no-unused-signal': 'error',
      'solid/no-store-mutation-outside-setter': 'error',
      'solid/no-unknown-namespaces': 'error',
      'solid/no-write-in-pure-computation': 'error',
      'solid/no-browser-globals-in-server-function': 'error',
      'solid/no-invalid-server-capture': 'error',
      'solid/require-async-server-function': 'error',
      'solid/valid-use-server': 'error',
      'solid/components-return-once': 'error',
      'solid/event-handlers': 'error',
      'solid/imports': 'error',
      'solid/no-react-deps': 'error',
      'solid/no-react-specific-props': 'error',
      'solid/reactivity': 'error',
      'solid/self-closing-comp': 'error',
      'solid/style-prop': 'error'
    }
  },
  {
    // These signals are the reactive-spread source under test.
    files: ['src/components/__tests__/custom-pages.test.tsx'],
    rules: { 'solid/no-unused-signal': 'off' }
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-ignore': true,
          'ts-expect-error': 'allow-with-description',
          minimumDescriptionLength: 10
        }
      ]
    }
  },
  // Type-aware rules: promises and thrown values.
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: {
          // tsconfig.json excludes this ambient declaration file.
          allowDefaultProject: ['start-env.d.ts']
        },
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/prefer-promise-reject-errors': 'error',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error'
    }
  },
  // Type-aware rules: casts, void, switches and awaits that hide intent.
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-base-to-string': 'error',
      '@typescript-eslint/no-for-in-array': 'error',
      '@typescript-eslint/no-meaningless-void-operator': 'error',
      '@typescript-eslint/no-misused-spread': 'error',
      '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'error',
      '@typescript-eslint/no-unnecessary-type-conversion': 'error',
      '@typescript-eslint/restrict-plus-operands': 'error',
      '@typescript-eslint/restrict-template-expressions': 'error',
      '@typescript-eslint/return-await': ['error', 'in-try-catch'],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true }
      ]
    }
  },
  {
    // Tests keep their assertions for now.
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: { '@typescript-eslint/no-unnecessary-type-assertion': 'error' }
  }
);
