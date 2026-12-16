import {
  type HTMLAttributes,
  type InjectionKey,
  type PropType,
  type Ref,
  type SVGAttributes,
  computed,
  h,
  inject,
  mergeProps,
  unref,
} from 'vue';

import { builtSet } from '@/components/icons';
import type { JSXComponent } from '@/types';
import { mergeDeep } from '@/util/common';
import { defineComponent } from '@/util/component/component';
import { propsFactory } from '@/util/component/props';

type IconComponent =
  | JSXComponent<IconProps>
  | JSXComponent<SVGAttributes | HTMLAttributes>;

export type IconValue =
  | string
  | (string | [path: string, opacity: number])[]
  | IconComponent
  | { component: JSXComponent; props?: any }
  | { alias: string; iconProps?: any };

export const IconPropOption = [
  String,
  Function,
  Object,
  Array,
] as PropType<IconValue>;

type IconProps = {
  tag: string;
  icon?: IconValue;
  disabled?: Boolean;
};

export interface IconSet {
  component: IconComponent;
}

export const IconValue = [
  String,
  Object,
  Array,
  Function,
] as PropType<IconValue>;

export type IconModuleOptions = {
  defaultSet?: string;
  sets?: Record<string, IconSet>;
  aliases?: Partial<Record<string, any>>;
};

export const pressIconPropsOptions = propsFactory(
  {
    icon: {
      type: IconValue,
    },
    tag: {
      type: String,
      required: true,
    },
  },
  'icon',
);

export const YComponentIcon = defineComponent({
  name: 'YComponentIcon',
  props: pressIconPropsOptions(),
  setup(props, { slots }) {
    return () => {
      const icon = props.icon as unknown;
      let Icon: JSXComponent = () => <></>;
      let iconProps: any = {};
      if (icon instanceof Object) {
        Icon = icon as JSXComponent;
        if ('component' in icon) {
          Icon = icon.component as JSXComponent;
          iconProps = (icon as any)?.props;
        }
      }
      return (
        <props.tag>
          {props.icon ? <Icon {...mergeProps(iconProps)} /> : slots.default?.()}
        </props.tag>
      );
    };
  },
});
export type YComponentIcon = InstanceType<typeof YComponentIcon>;

export const YSvgIcon = defineComponent({
  name: 'YSvgIcon',
  inheritAttrs: false,
  props: pressIconPropsOptions(),
  setup(props, { attrs }) {
    return () => {
      return (
        <props.tag {...attrs}>
          <svg
            class="y-icon__svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            role="img"
            aria-hidden="true"
          >
            {Array.isArray(props.icon) ? (
              props.icon.map((path) =>
                Array.isArray(path) ? (
                  <path d={path[0] as string} fill-opacity={path[1]}></path>
                ) : (
                  <path d={path as string}></path>
                ),
              )
            ) : (
              <path d={props.icon as string}></path>
            )}
          </svg>
        </props.tag>
      );
    };
  },
});
export type YSvgIcon = InstanceType<typeof YSvgIcon>;

export const YUYEON_ICON_KEY: InjectionKey<Required<IconModuleOptions>> =
  Symbol.for('yuyeon.icon');

export function createIconModule(
  options?: IconModuleOptions,
): Required<IconModuleOptions> {
  // Each entry is a complete icon definition, including any Vue component.
  return {
    defaultSet: options?.defaultSet ?? 'built',
    sets: { svg: { component: YSvgIcon }, ...options?.sets },
    aliases: { ...builtSet, ...options?.aliases },
  };
}

type IconInstance = {
  component: IconComponent;
  icon?: IconValue;
};

export function useIcon(iconProp: Ref<IconValue | undefined>) {
  const iconModule = inject(YUYEON_ICON_KEY);

  if (!iconModule) throw new Error('Not found provided "IconModule"');

  const iconData = computed<IconInstance>(() => {
    const iconMeta = unref(iconProp);

    if (!iconMeta) return { component: YComponentIcon };

    let icon: IconValue | undefined = iconMeta;

    if (
      typeof icon === 'object' &&
      'alias' in icon &&
      typeof icon.alias === 'string'
    ) {
      icon = icon.alias;
    }

    if (typeof icon === 'string') {
      icon = icon.trim();

      if (icon.startsWith('$')) {
        icon = iconModule.aliases?.[icon.slice(1)];
      }
    }

    if (!icon) throw new Error(`Could not find aliased icon "${iconMeta}"`);

    if (Array.isArray(icon)) {
      return {
        component: YSvgIcon,
        icon,
      };
    } else if (typeof icon !== 'string') {
      if (typeof iconMeta === 'object' && 'iconProps' in iconMeta) {
        // Only a descriptor carries prop values. A Vue component declares props.
        icon =
          'component' in icon
            ? {
                component: icon.component,
                props: mergeDeep(icon.props, iconMeta.iconProps),
              }
            : { component: icon as JSXComponent, props: iconMeta.iconProps };
      }

      return {
        component: YComponentIcon,
        icon,
      };
    }

    const iconSetName = Object.keys(iconModule.sets).find(
      (setName) => typeof icon === 'string' && icon.startsWith(`${setName}:`),
    );

    const iconName = iconSetName ? icon.slice(iconSetName.length + 1) : icon;
    const iconSet = iconModule.sets[iconSetName ?? iconModule.defaultSet];

    if (!iconSet?.component && typeof icon === 'string') {
      const text = new DOMParser().parseFromString(icon, 'text/xml');
      const svgNode = text.querySelector('svg');
      if (svgNode) {
        return {
          component: YComponentIcon,
          icon: {
            mounted() {
              svgNode.childNodes.forEach((child) => {
                this.$el?.appendChild(child);
              });
            },
            render: function () {
              const attrs: any = {};
              if (svgNode.hasAttributes()) {
                for (let i = 0; i < svgNode.attributes.length; i += 1) {
                  const attr = svgNode.attributes.item(i);
                  if (attr) {
                    attrs[`^${attr.name}`] = attr.value;
                  }
                }
              }

              const node = h('svg', { ...attrs }, []);
              return node;
            },
          } as any,
        };
      }
    }

    return {
      icon: iconName,
      component: iconSet.component,
    };
  });

  return {
    iconData,
  };
}
