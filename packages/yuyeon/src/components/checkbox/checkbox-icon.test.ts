import { describe, expect, it } from 'vitest';
import { createSSRApp, defineComponent, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { createDefaultsModule } from '@/composables/defaults';
import { YUYEON_DEFAULTS_KEY } from '@/composables/defaults/share';
import { YUYEON_I18N_KEY } from '@/composables/i18n/share';
import {
  createIconModule,
  YComponentIcon,
  YUYEON_ICON_KEY,
} from '@/composables/icon';
import { YUYEON_THEME_KEY } from '@/composables/theme';

import { YIconCheckbox } from '../icons';
import { YDataTable } from '../table/YDataTable';
import { YDataTableServer } from '../table/YDataTableServer';
import { YTreeView } from '../tree-view/YTreeView';
import { YCheckbox } from './YCheckbox';
import YInputCheckbox from './YInputCheckbox';

const CustomIcon = defineComponent({
  props: {
    checked: Boolean,
    indeterminate: Boolean,
    disabled: Boolean,
    label: { type: String, default: 'custom' },
  },
  setup(props) {
    return () =>
      h(
        'b',
        [
          props.label,
          props.checked && ' checked',
          props.indeterminate && ' mixed',
          props.disabled && ' disabled',
        ]
          .filter(Boolean)
          .join(''),
      );
  },
});

function render(
  node: VNode,
  defaults?: Record<string, unknown>,
  aliases?: Record<string, unknown>,
) {
  const app = createSSRApp({ render: () => node });
  app.provide(YUYEON_DEFAULTS_KEY, createDefaultsModule(defaults));
  app.provide(YUYEON_I18N_KEY, {});
  app.provide(YUYEON_THEME_KEY, { currentThemeKey: 'light' });
  app.provide(YUYEON_ICON_KEY, createIconModule({ aliases }));
  return renderToString(app);
}

describe('checkbox icons', () => {
  it('replaces complete aliases and sets without changing the built-ins', () => {
    const svg = { component: YComponentIcon };
    const icons = createIconModule({
      aliases: { checkbox: CustomIcon },
      sets: { svg },
    });
    expect(icons.aliases.checkbox).toBe(CustomIcon);
    expect(icons.sets.svg).toBe(svg);
    expect(createIconModule().aliases.checkbox).toBe(YIconCheckbox);
  });

  it('renders the built-in checkbox when there is no override', async () => {
    const html = await render(h(YCheckbox, { modelValue: true }));
    expect(html).toContain('y-icon-checkbox--checked');
  });

  it('passes state to a global alias without leaking component prop definitions', async () => {
    const html = await render(
      h(YCheckbox, { modelValue: true, disabled: true }),
      undefined,
      { checkbox: CustomIcon },
    );
    expect(html).toContain('<b>custom checked disabled</b>');
  });

  it('prefers slots and explicit icons over defaults and the global alias', async () => {
    const defaults = {
      YCheckbox: { checkboxIcon: '$local' },
      YInputCheckbox: { icon: '$checkbox' },
    };
    const aliases = {
      checkbox: CustomIcon,
      local: { component: CustomIcon, props: { label: 'local' } },
    };
    const html = await render(
      h('div', [
        h(YCheckbox),
        h(YInputCheckbox, { value: true }),
        h(YCheckbox, { checkboxIcon: '$checkbox' }),
        h(YCheckbox, { icon: { unchecked: '$checkbox' } }),
        h(YCheckbox, { checkboxIcon: '$missing' }, { icon: () => 'slot' }),
      ]),
      defaults,
      aliases,
    );
    expect(html.match(/<b>.*?<\/b>/g)).toEqual([
      '<b>local</b>',
      '<b>custom checked</b>',
      '<b>custom</b>',
      '<b>custom</b>',
    ]);
    expect(html).toContain('slot');
  });

  it('lets an explicit checkboxIcon override the legacy icon default', async () => {
    const html = await render(h(YCheckbox, { checkboxIcon: '$checkbox' }), {
      YCheckbox: { icon: '$missing' },
    });
    expect(html).toContain('y-icon-checkbox');
  });

  it('applies tree defaults to selection icons', async () => {
    const html = await render(
      h(YTreeView, { enableSelect: true, items: [{ id: 1, text: 'one' }] }),
      { YTreeView: { checkboxIcon: '$tree' } },
      { tree: CustomIcon },
    );
    expect(html).toContain('<b>custom</b>');
  });

  it.each([
    YDataTable,
    YDataTableServer,
  ])('applies $name defaults to the header and rows', async (Table) => {
    const html = await render(
      h(
        Table,
        {
          total: 3,
          enableSelect: true,
          headers: [{ key: 'id', text: 'ID', sortable: false }],
          items: [{ id: 1 }, { id: 2 }, { id: 3, disabled: true }],
          itemSelectable: (item: { disabled?: boolean }) => !item.disabled,
          modelValue: [1],
        },
        { bottom: () => null, leading: () => null },
      ),
      { [Table.name!]: { checkboxIcon: '$table' } },
      { table: CustomIcon },
    );
    expect(html.match(/<b>.*?<\/b>/g)).toEqual([
      '<b>custom mixed</b>',
      '<b>custom checked</b>',
      '<b>custom</b>',
      '<b>custom disabled</b>',
    ]);
  });
});
