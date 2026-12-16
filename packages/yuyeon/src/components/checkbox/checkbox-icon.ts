type CheckboxState = {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
};

export function getCheckboxIcon(
  alias: string | undefined,
  { checked, indeterminate = false, disabled = false }: CheckboxState,
) {
  return {
    alias: alias || '$checkbox',
    iconProps: { checked, indeterminate, disabled },
  };
}
