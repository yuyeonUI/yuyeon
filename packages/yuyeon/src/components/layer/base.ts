import {
  type ComponentInternalInstance,
  type ComponentPublicInstance,
  computed,
  getCurrentInstance,
  nextTick,
  type PropType,
  type Ref,
  ref,
  shallowRef,
  triggerRef,
  watchEffect,
  watchPostEffect,
} from 'vue';

import type { LiteralUnion, XYPoint } from '@/types';
import { propsFactory } from '@/util/component';

export type BaseType =
  | string
  | Element
  | ComponentPublicInstance
  | XYPoint
  | undefined;

interface BaseProps {
  base: BaseType;
  baseProps: Record<string, any> | undefined;
  modelValue?: boolean;
  pivot:
    | LiteralUnion<'parent' | 'cursor'>
    | Element
    | ComponentPublicInstance
    | XYPoint
    | undefined;
}

export const pressBasePropsOptions = propsFactory(
  {
    base: [String, Object, Array] as PropType<BaseType>,
    baseProps: Object as PropType<Record<string, any>>,
    pivot: {
      type: [String, Object, Array] as PropType<BaseProps['pivot']>,
    },
  },
  'YLayer.base',
);

export function useBase(props: BaseProps, active: Ref<boolean>) {
  const vm = getCurrentInstance()!;

  /**
   * baseRef
   */
  const base$ = ref();
  const baseSlot = ref();
  const baseEl = ref<Element>();
  const cursorPoint = ref<XYPoint>();
  const pivotDomChanges = shallowRef();

  const baseFromSlotEl = computed(() => {
    const el = baseSlot.value?.[0]?.el;
    if (el && el.nodeType === Node.ELEMENT_NODE) {
      return el;
    }
    return undefined;
  });

  const base = computed(() => {
    if (baseEl.value && !props.base) {
      return baseEl.value;
    }
    return getBase(props.base, vm);
  });

  const pivot = computed(() => {
    if (props.pivot === 'cursor' && cursorPoint.value) {
      return cursorPoint.value;
    }
    pivotDomChanges.value;
    return getPivot(props.pivot, vm) ?? base.value;
  });

  watchPostEffect((onCleanup) => {
    const target = props.pivot;
    if (!target || (typeof target !== 'string' && !('$el' in target))) return;

    // Selectors and component roots can change without a new prop value.
    const refreshPivot = () => triggerRef(pivotDomChanges);
    refreshPivot();
    if (!active.value) return;

    const observer = new MutationObserver(refreshPivot);
    observer.observe(document, {
      childList: true,
      subtree: true,
      attributes: typeof target === 'string',
    });
    onCleanup(() => observer.disconnect());
  });

  watchEffect(
    () => {
      if (!base$.value) {
        if (!baseFromSlotEl.value && props.base && !Array.isArray(props.base)) {
          baseEl.value = base.value as HTMLElement;
          return;
        }
        baseEl.value = baseFromSlotEl.value;
        return;
      }
      let toEl = base$.value;
      if (toEl.baseEl) {
        toEl = toEl.baseEl;
      }
      if (base$.value?.$el) {
        if (base$.value.$el.nodeType === Node.ELEMENT_NODE) {
          toEl = base$.value.$el;
        }
      }
      if (toEl?.nodeType !== Node.ELEMENT_NODE) {
        toEl = baseFromSlotEl.value;
      }
      baseEl.value = toEl;
    },
    { flush: 'post' },
  );

  // If the node is created before rendering or before its parent layer component, baseEl is looked up once more.
  nextTick(() => {
    if (vm?.proxy?.$el && !base.value) {
      baseEl.value = getBase(props.base, vm);
    }
  });

  return {
    base$,
    baseEl,
    baseSlot,
    base,
    baseFromSlotEl,
    pivot,
    cursorPoint,
  };
}

function getPivot(target: BaseProps['pivot'], vm: ComponentInternalInstance) {
  if (Array.isArray(target)) return target;

  if (target && typeof target === 'object' && 'baseEl' in target) {
    const baseEl = target.baseEl as Element | undefined;
    if (baseEl?.nodeType === Node.ELEMENT_NODE) return baseEl;
  }

  const el = getBase(target, vm);
  return el?.nodeType === Node.ELEMENT_NODE ? el : undefined;
}

function getBase(
  selector: BaseType,
  vm: ComponentInternalInstance,
): undefined | Element {
  if (!selector) return undefined;

  let ret: any;

  if (selector === 'parent') {
    const parent: Element | null | undefined = vm.proxy?.$el?.parentElement;
    ret = parent?.closest('[data-base-parent]') ?? parent ?? undefined;
  }
  // Selector
  else if (typeof selector === 'string') {
    ret = document.querySelector(selector);
  }
  // Component
  else if ('$el' in selector) {
    ret = selector.$el;
  }
  // HTMLElement | Element | [x, y]
  else {
    ret = selector;
  }

  return ret;
}
