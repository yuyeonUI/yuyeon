import { expect, test } from 'vitest';

import ko from '@/locales/ko';

import { constructYuyeonI18nAdapter } from './built-in';

test('translates the empty menu message and uses the fallback locale', () => {
  const { locale, t } = constructYuyeonI18nAdapter({ messages: { ko } });

  expect(t('$yuyeon.noItems')).toBe('No Options');

  locale.value = 'ko';
  expect(t('$yuyeon.noItems')).toBe('항목이 없습니다.');

  locale.value = 'fr';
  expect(t('$yuyeon.noItems')).toBe('No Options');
});
