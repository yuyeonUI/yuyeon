const componentGroups = {
  alert: ['YAlert'],
  app: ['YApp'],
  badge: ['YBadge'],
  button: ['YButton'],
  card: ['YCard', 'YCardBody', 'YCardFooter', 'YCardHeader'],
  checkbox: ['YCheckbox', 'YInputCheckbox'],
  chip: ['YChip'],
  combobox: ['YCombobox'],
  'date-picker': ['YDateCalendar', 'YDatePicker', 'YMonthPicker', 'YYearPicker'],
  dialog: ['YDialog'],
  divider: ['YDivider'],
  drawer: ['YDrawer'],
  dropdown: ['YDropdown'],
  'field-input': ['YFieldInput'],
  form: ['YForm'],
  hover: ['YHover'],
  icon: ['YIcon'],
  icons: [
    'YIconCheckbox',
    'YIconClear',
    'YIconExpand',
    'YIconPageControl',
    'YIconSort',
  ],
  img: ['YImg'],
  input: ['YInput'],
  'ip-field': ['YIpv4Field'],
  layer: ['YLayer'],
  list: ['YList', 'YListGroupHeader', 'YListItem'],
  loading: ['YSpinnerRing'],
  menu: ['YMenu'],
  pagination: ['YPagination'],
  panel: ['YDividePanel'],
  'progress-bar': ['YProgressBar'],
  'progress-ring': ['YProgressRing'],
  select: ['YSelect'],
  snackbar: ['YSnackbar'],
  switch: ['YSwitch'],
  tab: ['YTab', 'YTabs'],
  table: [
    'YTable',
    'YDataTable',
    'YDataTableServer',
    'YDataTableBody',
    'YDataTableRow',
    'YDataTableCell',
    'YDataTableControl',
    'YDataTableLayer',
    'YDataTableLayerRows',
    'YDataTableLayerRow',
  ],
  'text-ellipsis': ['YTextEllipsis'],
  'text-highlighter': ['YTextHighlighter'],
  'text-interpolation': ['YTi'],
  textarea: ['YTextarea'],
  tooltip: ['YTooltip'],
  transitions: [
    'YExpandHTransition',
    'YExpandVTransition',
    'YSlideHTransition',
    'YSlideVTransition',
  ],
  'tree-view': ['YTreeView', 'YTreeViewNode'],
};

const componentPaths = new Map<string, string>();
for (const [folder, names] of Object.entries(componentGroups)) {
  for (const name of names) {
    const file = folder === 'transitions' ? 'index' : name;
    componentPaths.set(name, `yuyeon/components/${folder}/${file}`);
  }
}

export function resolveYuyeonComponent(componentName: string) {
  const from = componentPaths.get(componentName);
  if (!from) return;

  return {
    from,
    name: componentName === 'YInputCheckbox' ? 'default' : componentName,
  };
}
