import * as allComponents from '@/components/';

import { init as initCore } from './core';

export function init(options: any = { credit: true }) {
  return initCore({
    ...options,
    components: options?.components ?? allComponents,
  });
}

export { useTheme, useYuyeon } from './core';
