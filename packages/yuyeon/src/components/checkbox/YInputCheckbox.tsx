import { ref, type SlotsType } from 'vue';

import { defineComponent, getUid } from '@/util/component';

import { YIcon } from '../icon';
import { getCheckboxIcon } from './checkbox-icon';

import './YInputCheckbox.scss';

export default defineComponent({
  name: 'YInputCheckbox',
  slots: Object as SlotsType<{
    icon: { checked: boolean };
  }>,
  props: {
    id: String,
    value: Boolean,
    icon: String,
    color: {
      type: String,
      default: 'primary',
    },
    disabled: Boolean,
    readonly: Boolean,
  },
  emits: ['focus', 'blur', 'click'],
  setup(props, { emit, slots }) {
    const counterId = getUid();
    const focused = ref(false);

    function onFocus(event: FocusEvent) {
      focused.value = true;
      emit('focus', event);
    }

    function onBlur(event: FocusEvent) {
      focused.value = false;
      emit('blur', event);
    }

    return () => {
      const { value: checked, disabled, color } = props;
      return (
        <div
          onClick={(event: MouseEvent) => emit('click', event)}
          class={[
            'y-input',
            'y-input--checkbox',
            {
              'y-input--active': checked,
              'y-input--focused': focused.value,
              [`color--${color}`]: !color.startsWith('#'),
            },
          ]}
        >
          <input
            id={`input-${props.id || counterId}`}
            aria-checked={checked}
            type="checkbox"
            checked={checked}
            onFocus={onFocus}
            onBlur={onBlur}
            disabled={disabled}
            readonly={props.readonly}
          />
          {slots.icon ? (
            slots.icon({ checked })
          ) : (
            <YIcon icon={getCheckboxIcon(props.icon, { checked, disabled })} />
          )}
        </div>
      );
    };
  },
});
