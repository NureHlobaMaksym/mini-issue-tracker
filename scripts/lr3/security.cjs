const security = require('eslint-plugin-security');
const project = require('node:module').createRequire(require('node:path').resolve('package.json'));
const ts = project('typescript-eslint');
module.exports = [{
  ...security.configs.recommended,
  files: ['backend/src/**/*.ts'],
  languageOptions: { parser: ts.parser, sourceType: 'module' },
  rules: {
    ...security.configs.recommended.rules,
    'no-restricted-syntax': ['warn', {
      selector: 'CallExpression[callee.type="MemberExpression"][callee.property.name=/^(prepare|exec)$/]:not([arguments.0.type="Literal"]):not([arguments.0.type="TemplateLiteral"][arguments.0.expressions.length=0])',
      message: 'SQLite: review nonliteral SQL and verify value binding.'
    }]
  }
}];