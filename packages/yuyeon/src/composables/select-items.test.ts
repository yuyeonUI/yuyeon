import { describe, expect, it, onTestFinished } from 'vitest';
import { createRenderer, ref, toRaw } from 'vue';

import { useSelectItems } from './select-items';

const renderer = createRenderer<object, object>({
  createComment: () => ({}),
  createElement: () => ({}),
  createText: () => ({}),
  insert: () => {},
  nextSibling: () => null,
  parentNode: () => null,
  patchProp: () => {},
  remove: () => {},
  setElementText: () => {},
  setText: () => {},
});

function mountSelection(props: Record<string, unknown>) {
  let selection: ReturnType<typeof useSelectItems>;
  const app = renderer.createApp({
    setup() {
      selection = useSelectItems(
        { itemKey: 'value', itemText: 'text', multiple: true, ...props },
        ref(null),
        () => {},
      );
      return () => null;
    },
  });
  app.mount({});
  onTestFinished(() => app.unmount());
  return selection!;
}

describe('select item comparison', () => {
  it('highlights equivalent options and removes the matching model entry', () => {
    const selection = mountSelection({
      items: [
        { value: 'alpha', text: 'Alpha' },
        { value: 'Alpha', text: 'Alias' },
        { value: 'beta', text: 'Beta' },
      ],
      modelValue: ['unmatched', 'ALPHA'],
      itemComparator: (option: string, value: string) =>
        option.toLowerCase() === value.toLowerCase(),
    });
    const [alpha, alias, beta] = selection.items.value;

    expect(selection.selections.value).toEqual([alpha]);
    expect(selection.isSelected(alias)).toBe(true);

    selection.select(beta);
    expect(selection.model.rxValue).toEqual(['unmatched', 'ALPHA', 'beta']);

    selection.select(alias);
    expect(selection.model.rxValue).toEqual(['unmatched', 'beta']);
    expect(selection.isSelected(alpha)).toBe(false);
  });

  it('respects a reference comparator for returned items', () => {
    const option = { value: 'alpha', text: 'Alpha' };
    const selection = mountSelection({
      items: [option],
      modelValue: [{ ...option }],
      returnItem: true,
      itemComparator: (option: object, value: object) =>
        toRaw(option) === toRaw(value),
    });
    const [item] = selection.items.value;

    expect(selection.selections.value).toEqual([]);
    expect(selection.isSelected(item)).toBe(false);

    selection.select(item);
    expect(selection.model.rxValue).toHaveLength(2);
    expect(selection.isSelected(item)).toBe(true);
  });
});
