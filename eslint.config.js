import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist', 'test-results'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: { allowDefaultProject: ['eslint.config.js'] } },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            'react*',
            'i18next*',
            '../ui/*',
            '../storage/*',
            '../app/*',
            '../pages/*',
            '../cloth/*',
          ],
        },
      ],
    },
  },
  {
    files: ['src/pages/**', 'src/app/**', 'src/ui/**', 'src/cloth/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/domain/analytics'],
              allowTypeImports: true,
              message: 'Take results from domain/audience, which applies the privacy rule.',
            },
          ],
        },
      ],
    },
  },
)
