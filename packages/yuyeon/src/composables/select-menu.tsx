import {
  computed,
  nextTick,
  type Ref,
  ref,
  vShow,
  watch,
  withDirectives,
} from 'vue';

import { YCard } from '@/components/card';
import { YDivider } from '@/components/divider';
import { YList, YListGroupHeader, YListItem } from '@/components/list';
import { YMenu } from '@/components/menu';
import { YProgressBar } from '@/components/progress-bar';
import { useI18n } from '@/composables/i18n';
import type { ListItem } from '@/composables/list-items';
import { useVirtualFocus } from '@/composables/virtual-focus';
import { getHtmlElement } from '@/util/component';
import Environments from '@/util/environments';
import { getScrollParent } from '@/util/scroll';

type SelectSlots = Record<string, any>;

type UseSelectMenuOptions = {
  items: Readonly<Ref<ListItem[]>>;
  selections: Readonly<Ref<ListItem[]>>;
  opened: Ref<boolean>;
  inputRef: Ref<any>;
  idPrefix: string;
  autocomplete: () => 'none' | 'list';
  visibleItems?: Readonly<Ref<ListItem[]>>;
  search?: Readonly<Ref<string>>;
  searchLoading?: { value: boolean };
  activeOffset?: { value: number };
  scrollActiveItemOnKeyboardOnly?: boolean;
  loadMore?: {
    enabled: Readonly<Ref<boolean>>;
    request: () => void;
  };
  isSelected: (item: ListItem) => boolean;
  isNonSelectableItem: (item: ListItem) => boolean;
  select: (item: ListItem, event?: Event) => void;
  contentClass?: string;
  openOnClickBase?: boolean;
  preserveFocusOnItemMousedown?: boolean;
};

export function useSelectMenu(
  props: any,
  slots: SelectSlots,
  options: UseSelectMenuOptions,
) {
  const menuRef = ref<InstanceType<typeof YMenu>>();
  const listRef = ref<InstanceType<typeof YList>>();
  const cardRef = ref<InstanceType<typeof YCard>>();
  const listEndRef = ref<HTMLElement>();
  const { opened, search, loadMore } = options;
  const visibleItems = options.visibleItems ?? options.items;
  const { t } = useI18n();

  const virtualFocus = useVirtualFocus({
    items: visibleItems,
    opened,
    inputRef: options.inputRef,
    isNonSelectableItem: options.isNonSelectableItem,
    idPrefix: options.idPrefix,
    hasCustomMenu: !!slots.menu,
    autocomplete: options.autocomplete,
    preserveOnAppend: search
      ? {
          query: search,
          isSameItem: (previous, item) =>
            props.itemComparator(item.value, previous.value),
        }
      : undefined,
  });
  const { activeItem, activeOptionId, listId } = virtualFocus;

  const extraMenuProps = computed(() => ({
    ...props.menuProps,
    ...(props.openOnFocus === undefined
      ? {}
      : { openOnFocus: props.openOnFocus }),
    ...(options.openOnClickBase === undefined
      ? {}
      : { openOnClickBase: options.openOnClickBase }),
    disabled: props.disabled || props.menuProps?.disabled,
    preventCloseBubble: true,
  }));

  const baseEl = computed(() => menuRef.value?.baseEl);
  const canLoadMore = computed(
    () =>
      opened.value && loadMore?.enabled.value && !extraMenuProps.value.disabled,
  );

  if (loadMore && Environments.canUseIntersectionObserver) {
    let requested = false;
    watch(
      [
        listEndRef,
        () => options.items.value.length,
        () => search?.value,
        () => options.searchLoading?.value,
      ],
      (
        [end, count, search, loading],
        [previousEnd, previousCount, previousSearch],
        onCleanup,
      ) => {
        if (
          end !== previousEnd ||
          count !== previousCount ||
          search !== previousSearch
        ) {
          requested = false;
        }

        const root = end?.parentElement;
        if (!end || !root || loading) return;

        let observing = true;
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (
              !observing ||
              !canLoadMore.value ||
              options.searchLoading?.value
            ) {
              return;
            }

            if (!entry?.isIntersecting) {
              requested = false;
            } else if (!requested) {
              requested = true;
              loadMore.request();
            }
          },
          { root },
        );

        observer.observe(end);
        onCleanup(() => {
          observing = false;
          observer.disconnect();
        });
      },
      { flush: 'post' },
    );
  }

  function onClickItem(item: ListItem, event: MouseEvent) {
    if (item.disabled || options.isNonSelectableItem(item)) return;
    options.select(item, event);
    if (!props.multiple) {
      setTimeout(() => {
        opened.value = false;
      }, 40);
    }
  }

  function onBlur(_event: FocusEvent) {
    requestAnimationFrame(() => {
      const contentEl = (menuRef.value as any)?.layer$?.content$;
      if (contentEl?.contains(document.activeElement)) {
        return;
      }
      if (opened.value && props.closeOnBlur) {
        opened.value = false;
      }
    });
  }

  function scrollToActiveItem() {
    if (options.selections.value.length === 0 && !activeItem.value) {
      return;
    }
    const listEl = getHtmlElement(listRef.value);
    if (!listEl) return;

    const activeEl = (
      listEl.querySelector('.y-combobox__item--focused') ??
      listEl.querySelector('.y-list-item--active')
    ) as HTMLElement | null;
    const contentEl = (menuRef.value as any)?.layer$?.content$ as
      | HTMLElement
      | undefined;
    if (!activeEl || !contentEl) return;

    const scrollEl = getScrollParent(activeEl);
    if (
      scrollEl &&
      (contentEl.contains(scrollEl) || contentEl.isSameNode(scrollEl))
    ) {
      const activeOffset = Math.max(0, options.activeOffset?.value ?? 0);
      scrollEl.scrollTo({
        top: activeEl.offsetTop - activeOffset,
        behavior: 'smooth',
      });
    }
  }

  function navigateWithKeyboard(direction: 1 | -1) {
    const previousItem = activeItem.value;
    virtualFocus.openOrMoveActiveItem(direction);
    const item = activeItem.value;
    if (
      options.scrollActiveItemOnKeyboardOnly &&
      item &&
      item !== previousItem
    ) {
      nextTick(() => {
        if (opened.value && activeItem.value === item) {
          scrollToActiveItem();
        }
      });
    }
  }

  if (!options.scrollActiveItemOnKeyboardOnly) {
    watch(opened, (isOpened) => {
      if (isOpened) {
        nextTick(scrollToActiveItem);
      }
    });

    watch(
      () => options.activeOffset?.value,
      () => nextTick(scrollToActiveItem),
    );
  }

  watch(
    [search ? activeOptionId : activeItem, () => search?.value],
    ([, query], [, previousQuery]) => {
      if (query !== previousQuery) {
        const card = getHtmlElement(cardRef.value);
        if (card) card.scrollTop = 0;
      } else if (!options.scrollActiveItemOnKeyboardOnly) {
        scrollToActiveItem();
      }
    },
    { flush: 'post' },
  );

  function renderList() {
    return (
      <YList ref={listRef} {...(listId ? { id: listId } : {})}>
        {visibleItems.value.map((item, index) => {
          if (item.raw?.type === 'divider') {
            return withDirectives(<YDivider />, [[vShow, !item.hide]]);
          }
          if (item.raw?.type === 'header') {
            return withDirectives(
              <YListGroupHeader>{item.text}</YListGroupHeader>,
              [[vShow, !item.hide]],
            );
          }

          const selected = options.isSelected(item);
          const focused = activeItem.value === item;
          const itemProps = {
            item: item.raw,
            internalItem: item,
            value: item.value,
            text: item.text,
            selected,
            focused,
            select: (event?: Event) => options.select(item, event),
          };

          return withDirectives(
            <YListItem
              {...props.listItemProps}
              onClick={(event) => onClickItem(item, event)}
              onMousedown={
                options.preserveFocusOnItemMousedown
                  ? (event: MouseEvent) => event.preventDefault()
                  : undefined
              }
              id={listId ? `${listId}-${index}` : undefined}
              role={listId ? 'option' : undefined}
              aria-selected={listId ? selected : undefined}
              class={[
                {
                  'y-list-item--active': selected,
                  'y-list-item--focused': focused,
                  'y-combobox__item--focused': focused,
                },
              ]}
              disabled={item.disabled}
            >
              {{
                default: () => (slots.item ? slots.item(itemProps) : item.text),
                leading: slots['item-leading']
                  ? () => slots['item-leading'](itemProps)
                  : undefined,
                trailing: slots['item-trailing']
                  ? () => slots['item-trailing'](itemProps)
                  : undefined,
              }}
            </YListItem>,
            [[vShow, !item.hide]],
          );
        })}
      </YList>
    );
  }

  function renderMenu() {
    const contentClass = options.contentClass ?? 'y-select__content';
    const searchLoading = () =>
      options.searchLoading?.value ? <YProgressBar indeterminate /> : undefined;
    // Loading a page should leave the rows above it in place.
    const hasItems = visibleItems.value.length > 0;
    const loadingAtEnd = loadMore?.enabled.value && hasItems;

    return (
      <YMenu
        ref={menuRef}
        offset={props.offset}
        position={props.position}
        align={props.align}
        origin={props.origin}
        content-classes={[contentClass]}
        maxHeight={props.maxHeight}
        open-delay={props.openDelay}
        close-delay={props.closeDelay}
        base="parent"
        {...extraMenuProps.value}
        v-model={opened.value}
      >
        {{
          default: slots.menu
            ? () => (
                <>
                  {searchLoading()}
                  {slots.menu()}
                </>
              )
            : () => (
                <YCard ref={cardRef}>
                  {!loadingAtEnd && searchLoading()}
                  {slots['menu-prepend']?.()}
                  {hasItems ? (
                    renderList()
                  ) : (
                    <div class="y-select__no-options">
                      {slots['no-options']
                        ? slots['no-options']()
                        : t('$yuyeon.noItems')}
                    </div>
                  )}
                  {loadingAtEnd && searchLoading()}
                  {slots['menu-append']?.()}
                  {canLoadMore.value && (
                    <div
                      ref={listEndRef}
                      aria-hidden="true"
                      style={{ height: '1px' }}
                    />
                  )}
                </YCard>
              ),
        }}
      </YMenu>
    );
  }

  return {
    menuRef,
    baseEl,
    onBlur,
    navigateWithKeyboard,
    renderMenu,
    virtualFocus,
  };
}
