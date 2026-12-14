import { constructYuyeonI18nAdapter } from '@/i18n/built-in';
import type { LocaleOptions } from '@/i18n/types';

export function createLocaleModule(options?: LocaleOptions) {
  return options?.adapter?.name
    ? options.adapter
    : constructYuyeonI18nAdapter(options);
}
