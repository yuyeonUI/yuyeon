import {
  computed,
  type PropType,
  ref,
  type SlotsType,
  toRef,
  watch,
  withModifiers,
} from 'vue';

import { useModelDuplex } from '@/composables/communication';
import { useRender } from '@/composables/component';
import { useTimer } from '@/composables/timing';
import { animate } from '@/util/animation';
import { omit } from '@/util/common';
import {
  bindClasses,
  chooseProps,
  defineComponent,
  propsFactory,
} from '@/util/component';

import { pressYLayerProps, YLayer } from '../layer';
import { YPlate } from '../plate';

import './YSnackbar.scss';

const snackbarEnterOffset = 40;

function snackbarTransform(transform: string | null, translateY: string) {
  const baseTransform = (transform ?? '')
    .replace(/\bnone\b|\btranslateY\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return [baseTransform, `translateY(${translateY})`].filter(Boolean).join(' ');
}

const defaultSnackbarTransition = {
  name: 'y-snackbar',
  onBeforeEnter: (direction: 'top' | 'bottom') => (el: HTMLElement) => {
    if (!el.hasAttribute('data-transform')) {
      const cache = el.style.getPropertyValue('transform');
      el.setAttribute('data-transform', cache);
      el.setAttribute('data-direction', direction);
      el.style.setProperty(
        'transform',
        snackbarTransform(
          cache,
          `${direction === 'top' ? '-' : ''}${snackbarEnterOffset}px`,
        ),
      );
    }
  },
  onEnter(el: HTMLElement, done: () => void) {
    const cache = el.getAttribute('data-transform');
    const direction = el.getAttribute('data-direction');
    if (!direction || cache === null) {
      done();
      return;
    }
    animate(
      el,
      [
        {
          transform: snackbarTransform(
            cache,
            `${direction === 'top' ? '-' : ''}${snackbarEnterOffset}px`,
          ),
        },
        {
          transform: snackbarTransform(cache, '0'),
        },
      ],
      {
        duration: 300,
        easing: 'cubic-bezier(0.25, 0.8, 0.5, 1)',
        fill: 'forwards',
      },
    ).then(() => {
      el.removeAttribute('data-transform');
      el.removeAttribute('data-direction');
      el.style.setProperty('transform', cache);
      done();
    });
  },
};

export const pressYSnackbarPropsOptions = propsFactory(
  {
    ...pressYLayerProps({
      scrollStrategy: 'none' as const,
      position: 'top center',
    }),
    modelValue: {
      type: Boolean as PropType<boolean>,
    },
    contentClasses: {
      type: [Array, String, Object] as PropType<
        string[] | string | Record<string, any>
      >,
    },
    transition: {
      type: [String, Object] as PropType<string | any>,
      default: () => ({ ...defaultSnackbarTransition }),
    },
    /**
     * @property Number
     *
     * The amount of time the snackbar should be displayed.
     * @default 4000
     */
    duration: {
      type: Number as PropType<number>,
      default: 4000,
    },
    closeClickContent: {
      type: Boolean,
      default: true,
    },
  },
  'YSnackbar',
);

export const YSnackbar = defineComponent({
  name: 'YSnackbar',
  slots: Object as SlotsType<{
    default: any;
  }>,
  components: { YPlate, YLayer },
  emits: ['update:modelValue', 'click'],
  props: {
    ...pressYSnackbarPropsOptions(),
  },
  setup(props, { emit, slots }) {
    const active = useModelDuplex(props);
    const layer = ref<typeof YLayer>();
    const hover = ref(false);
    const duration = toRef(props, 'duration');

    const { start, stop, reset } = useTimer(dismiss, duration);

    const classes = computed(() => {
      return {
        'y-snackbar': true,
      };
    });

    const computedContentClasses = computed<Record<string, boolean>>(() => {
      const boundClasses = bindClasses(props.contentClasses);
      return {
        ...boundClasses,
        'y-snackbar__display': true,
      };
    });

    const computedInset = computed(() => {
      const [first, second] = props.position?.split(' ') ?? [];
      let y = 'top';
      let x = 'left';
      if (second) {
        x = second;
        y = first;
      } else if (first === 'bottom') {
        y = 'bottom';
      } else {
        x = first;
      }
      const ret = {
        [x === 'center' ? 'left' : x]: x === 'center' ? `50%` : 0,
        [y]: 0,
        '--y-snackbar-leave-offset': `${props.position.includes('top') ? '-' : ''}${snackbarEnterOffset / 4}px`,
      } as any;
      if (x === 'center') {
        ret.transform = 'translateX(-50%)';
      }
      return ret;
    });

    const proxyTransition = computed(() => {
      const { transition, position } = props;
      if (transition?.name === 'y-snackbar') {
        return {
          ...transition,
          onBeforeEnter: defaultSnackbarTransition.onBeforeEnter(
            position.includes('top') ? 'top' : 'bottom',
          ),
        };
      }
      return props.transition;
    });

    watch(hover, (neo: boolean) => {
      if (neo) {
        stop();
      } else {
        setTimer();
      }
    });

    watch(
      () => props.duration,
      (neo) => {
        if (!Number.isNaN(neo) && active.value) {
          reset();
          setTimer();
          if (hover.value) {
            stop();
          }
        }
      },
    );

    watch(
      active,
      (neo: boolean) => {
        if (neo) {
          setTimer();
        } else {
          reset();
        }
      },
      { immediate: true },
    );

    function dismiss() {
      active.value = false;
    }

    function setTimer() {
      if (props.duration > 0) {
        start();
      }
    }

    function onClickContent(event: Event) {
      emit('click', event);
      if (props.closeClickContent) {
        active.value = false;
      }
    }

    useRender(() => {
      return (
        <YLayer
          ref="layer"
          {...omit(chooseProps(props, YLayer.props), [
            'scrim',
            'transition',
            'content-classes',
            'classes',
          ])}
          modelValue={active.value}
          onUpdate:modelValue={(v) => {
            active.value = v;
          }}
          classes={classes.value}
          content-classes={computedContentClasses.value}
          scrim={false}
          content-styles={computedInset.value}
          transition={proxyTransition.value as any}
        >
          {{
            default: () => (
              <>
                <YPlate></YPlate>
                <div
                  class="y-snackbar__content"
                  tabindex={0}
                  onKeydown={(e) => {
                    if (e.key === 'Enter') {
                      onClickContent(e);
                    }
                  }}
                  onClick={withModifiers(onClickContent, ['exact'])}
                  onMouseenter={() => {
                    hover.value = true;
                  }}
                  onMouseleave={() => {
                    hover.value = false;
                  }}
                >
                  {slots.default?.()}
                </div>
              </>
            ),
          }}
        </YLayer>
      );
    });

    return {
      active,
      layer,
      baseEl: computed(() => layer.value?.baseEl),
      hover,
      classes,
      computedContentClasses,
      computedInset,
      proxyTransition,
      onClickContent,
    };
  },
});

export type YSnackbar = InstanceType<typeof YSnackbar>;
