import { readFile, realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { babelParse, MagicString, walkIdentifiers } from 'vue/compiler-sfc';

import { resolveYuyeonComponent } from './resolver';

type SassVariables = Readonly<Record<string, string | number | boolean>>;

export interface YuyeonViteOptions {
  styles?: {
    variables?: SassVariables;
    components?: Readonly<Record<string, SassVariables>>;
  };
}

function configureSassModule(
  path: string,
  namespace: string,
  variables?: SassVariables,
) {
  const overrides = Object.entries(variables ?? {}).map(
    ([name, value]) =>
      `  ${name.startsWith('$') ? name : `$${name}`}: ${value}`,
  );
  if (!overrides.length) return '';

  return `@use ${JSON.stringify(path)} as ${namespace} with (\n${overrides.join(',\n')}\n);\n`;
}

function isVueTemplate(id: string) {
  const [filename, query] = id.split('?', 2);
  const params = new URLSearchParams(query);
  if (!params.has('vue')) return filename.endsWith('.vue');

  const type = params.get('type');
  return type === 'template' || (type === 'script' && params.has('setup'));
}

export default function yuyeon(options: YuyeonViteOptions = {}): Plugin {
  const { variables, components } = options.styles ?? {};
  const libraryDir = fileURLToPath(new URL('.', import.meta.url));

  return {
    name: 'yuyeon:auto-import',
    enforce: 'post',
    config() {
      return {
        resolve: { alias: [{ find: /^yuyeon$/, replacement: 'yuyeon/core' }] },
      };
    },
    async load(id) {
      if (!variables && !components) return;

      const [filename] = id.split('?', 1);
      if (!isAbsolute(filename) || !filename.endsWith('.scss')) return;

      const realFilename = await realpath(filename).catch(() => filename);
      const stylesheet = relative(libraryDir, realFilename)
        .split(sep)
        .join('/');
      const isComponentStyle = stylesheet.startsWith('components/');
      if (!isComponentStyle && stylesheet !== 'styles/base.scss') return;

      const sharedModule = relative(
        dirname(stylesheet),
        'styles/_variables.scss',
      )
        .split(sep)
        .join('/');
      const componentVariables = isComponentStyle
        ? components?.[basename(stylesheet, '.scss')]
        : undefined;

      // Component defaults may read variables from the shared module.
      const configuration =
        configureSassModule(sharedModule, 'yuyeon-style-config', variables) +
        configureSassModule(
          './variables',
          'yuyeon-component-config',
          componentVariables,
        );
      if (!configuration) return;

      const source = new MagicString(await readFile(filename, 'utf8'));
      source.prepend(configuration);
      return {
        code: source.toString(),
        map: source.generateMap({
          hires: true,
          source: filename,
          includeContent: true,
        }),
      };
    },
    transform(code, id) {
      if (!isVueTemplate(id) || !code.includes('resolveComponent')) return;

      const { program } = babelParse(code, {
        sourceType: 'module',
        plugins: ['typescript', 'jsx'],
      });
      const helpers = new Set<string>();
      for (const statement of program.body) {
        if (
          statement.type !== 'ImportDeclaration' ||
          statement.source.value !== 'vue'
        )
          continue;
        for (const specifier of statement.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'resolveComponent'
          ) {
            helpers.add(specifier.local.name);
          }
        }
      }
      if (!helpers.size) return;

      const source = new MagicString(code);
      const bindings = new Map<string, string>();
      const imports: string[] = [];
      let nextId = 0;
      function allocateBinding() {
        let binding: string;
        do {
          binding = `__yuyeon_${nextId++}`;
        } while (code.includes(binding));
        return binding;
      }
      const selectComponent = allocateBinding();

      walkIdentifiers(program, (identifier, call, parents) => {
        if (
          call?.type !== 'CallExpression' ||
          call.callee !== identifier ||
          !helpers.has(identifier.name)
        )
          return;

        // Only rewrite template declarations, leaving user calls and self references alone.
        const declaration = parents[parents.length - 2];
        const [tag] = call.arguments;
        if (
          declaration?.type !== 'VariableDeclarator' ||
          declaration.init !== call ||
          declaration.id.type !== 'Identifier' ||
          !declaration.id.name.startsWith('_component_') ||
          call.arguments.length !== 1 ||
          tag?.type !== 'StringLiteral' ||
          call.start == null ||
          call.end == null
        )
          return;

        const name = tag.value.replace(
          /(^|-)(\w)/g,
          (_, _separator, letter: string) => letter.toUpperCase(),
        );
        const component = resolveYuyeonComponent(name);
        if (!component) return;

        let binding = bindings.get(name);
        if (!binding) {
          binding = allocateBinding();
          bindings.set(name, binding);
          imports.push(
            `import { ${component.name} as ${binding} } from ${JSON.stringify(component.from)};`,
          );
        }
        source.overwrite(
          call.start,
          call.end,
          `${selectComponent}(${JSON.stringify(tag.value)}, ${binding})`,
        );
      });

      if (!imports.length) return;

      // Vue's explicit local and global registrations take priority over auto imports.
      const resolveDynamic = allocateBinding();
      source.prepend(
        [
          ...imports,
          `import { resolveDynamicComponent as ${resolveDynamic} } from 'vue';`,
          `const ${selectComponent} = (name, fallback) => {`,
          `  const resolved = ${resolveDynamic}(name);`,
          '  return resolved === name ? fallback : resolved;',
          '};',
          '',
        ].join('\n'),
      );
      return {
        code: source.toString(),
        map: source.generateMap({
          hires: true,
          source: id,
          includeContent: true,
        }),
      };
    },
  };
}
