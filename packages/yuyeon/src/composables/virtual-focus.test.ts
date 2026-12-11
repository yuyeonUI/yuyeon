import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref, shallowRef } from 'vue';

import type { ListItem } from './list-items';
import { useVirtualFocus } from './virtual-focus';

function makeItems(...values: number[]): ListItem[] {
  return values.map((value) => {
    const text = `Option ${value}`;
    return {
      value,
      text,
      raw: { value, text },
      props: { value, text },
      disabled: false,
      hide: false,
    };
  });
}

describe('virtual focus with paginated results', () => {
  it('keeps the active option when a page is appended and resets for a new query', async () => {
    const items = shallowRef(makeItems(1, 2, 3));
    const opened = ref(false);
    const query = ref('initial');
    const scope = effectScope();

    try {
      const focus = scope.run(() =>
        useVirtualFocus({
          items,
          opened,
          inputRef: ref(null),
          isNonSelectableItem: () => false,
          idPrefix: 'test',
          hasCustomMenu: false,
          autocomplete: () => 'list',
          preserveOnAppend: {
            query,
            isSameItem: (previous, item) => previous.value === item.value,
          },
        }),
      )!;

      focus.openOrMoveActiveItem(1);
      focus.openOrMoveActiveItem(-1);
      const activeOptionId = focus.activeOptionId.value;
      expect(focus.activeItem.value?.value).toBe(3);

      items.value = makeItems(1, 2, 3, 4, 5);
      await nextTick();
      expect(focus.activeItem.value?.value).toBe(3);
      expect(focus.activeOptionId.value).toBe(activeOptionId);

      focus.moveActiveItem(1);
      expect(focus.activeItem.value?.value).toBe(4);

      query.value = 'next';
      items.value = makeItems(1, 2, 3, 4, 5, 6);
      await nextTick();
      expect(focus.activeItem.value?.value).toBe(1);
    } finally {
      scope.stop();
    }
  });
});
