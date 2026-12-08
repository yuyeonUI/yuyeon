# yuyeon
Vue 3 UI Library

Inspire MDC, Fluent 2, Vuetify.
Copy and Using components & compositions & structures until Beta version

I want to make some structures original.

## Automatic component imports with Vite

Add `yuyeon()` beside the Vue plugin in `vite.config.ts`:

```ts
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import yuyeon from 'yuyeon/vite';

export default defineConfig({
  plugins: [vue(), yuyeon()],
});
```

Keep installing Yuyeon with `app.use(init())` from `yuyeon`. The Vite plugin uses the core entry and imports individual components for tags such as `<y-button>` and `<YDialog>` in Vue templates.

For `<component :is="...">`, import the component and pass it as a value, or register it explicitly with `init({ components })` if `:is` uses a name. Outside Vite, the `yuyeon` entry continues to register the full component set by default.

### Auto imports in compiled dependencies

If an ESM package was built with Yuyeon components resolved at runtime, list its package name in `autoImport.include`:

```ts
yuyeon({
  autoImport: { include: ['@example/ui-kit'] },
});
```

The plugin converts that package's compiled Vue component lookups into individual imports and excludes the package from Vite's development pre-bundling so the transform can run.

> [!WARNING]
> In development, Vite can serve nested CommonJS dependencies of an included package without converting them to ES modules. This can stop the app from loading with errors such as `does not provide an export named 'default'`.

Add the affected CommonJS entry point to Vite's `optimizeDeps.include`. The `parent-package > dependency` syntax selects the copy used by the included package. [Vite dependency optimization options](https://vite.dev/config/dep-optimization-options#optimizedeps-exclude)

```ts
export default defineConfig({
  plugins: [
    vue(),
    yuyeon({ autoImport: { include: ['@example/ui-kit'] } }),
  ],
  optimizeDeps: {
    include: ['lodash/groupBy'],
  },
});
```

Restart Vite with `--force` if it still serves the cached dependency.

## Customize shared Sass variables

Pass overrides to `styles.variables` in `vite.config.ts`:

```ts
export default defineConfig({
  plugins: [
    vue(),
    yuyeon({
      styles: {
        variables: {
          'border-radius-root': '6px',
          'space-unit': '8px',
          'space-max-times': 12,
        },
      },
    }),
  ],
});
```

The option accepts Yuyeon's shared Sass variables declared with `!default`. Variable names can include the leading `$`. Pass Sass expressions such as lengths and maps as strings. Omitted variables keep their defaults.

## Customize component Sass variables

Use `styles.components` with the PascalCase name of the component that owns the stylesheet. Each entry overrides that component's Sass variables declared with `!default`. For example, `YCard` owns the card header and footer styles.

```ts
yuyeon({
  styles: {
    variables: {
      'border-radius-root': '6px',
    },
    components: {
      YButton: {
        'button-border-radius': '16px',
        'button-before-opacity': 0.12,
      },
      YCard: {
        'card__padding': '32px',
      },
    },
  },
});
```

The button uses a 16px radius. The card uses the shared 6px radius and 32px padding.
