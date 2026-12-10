// biome-ignore lint/suspicious/noShadowRestrictedNames: <explanation>
export function hasOwnProperty(object: any, property: string) {
  if (object) {
    return Object.hasOwn(object, property);
  }
  return false;
}

export function getNestedValue(
  obj: any,
  path: (string | number)[],
  fallback?: any,
): any {
  const last = path.length - 1;
  let traversObj = obj;

  if (last < 0) return traversObj === undefined ? fallback : traversObj;

  for (let i = 0; i < last; i += 1) {
    if (traversObj == null) {
      return fallback;
    }
    traversObj = traversObj[path[i]];
  }

  if (traversObj == null) return fallback;

  return traversObj[path[last]] === undefined
    ? fallback
    : traversObj[path[last]];
}

function resolveObjectPath(obj: unknown, key: string): string[] {
  const nestedPath = /\.|\[(?:[^\[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
  if (!nestedPath.test(key) || key in Object(obj)) {
    return [key];
  }

  // Quoted bracket keys can contain dots and escaped characters.
  const path = key.startsWith('.') ? [''] : [];
  const segmentPattern =
    /[^.\[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
  for (const [segment, number, quote, quotedKey] of key.matchAll(
    segmentPattern,
  )) {
    path.push(
      quote ? quotedKey.replace(/\\(\\)?/g, '$1') : (number ?? segment),
    );
  }
  return path;
}

export function setObjectValueByPath(
  obj: unknown,
  key: string,
  value: unknown,
) {
  if (obj == null || (typeof obj !== 'object' && typeof obj !== 'function')) {
    return;
  }

  const path = resolveObjectPath(obj, key);
  if (
    path.some((part) =>
      ['__proto__', 'constructor', 'prototype'].includes(part),
    )
  ) {
    return;
  }

  let target = obj as Record<string, unknown>;
  for (const [index, part] of path.entries()) {
    const nextPart = path[index + 1];
    if (nextPart === undefined) {
      target[part] = value;
      return;
    }

    const child = Object.prototype.hasOwnProperty.call(target, part)
      ? target[part]
      : undefined;
    if (
      child == null ||
      (typeof child !== 'object' && typeof child !== 'function')
    ) {
      const isIndex =
        /^(0|[1-9]\d*)$/.test(nextPart) &&
        Number(nextPart) < Number.MAX_SAFE_INTEGER;
      target[part] = isIndex ? [] : {};
    }
    target = target[part] as Record<string, unknown>;
  }
}

export function getObjectValueByPath(
  obj: any,
  path: string,
  fallback?: any,
): any {
  if (obj == null || typeof path !== 'string') {
    return fallback;
  }

  const keys = resolveObjectPath(obj, path);
  if (!keys.length || keys.includes('__proto__')) {
    return fallback;
  }

  return getNestedValue(obj, keys, fallback);
}

export function mergeDeep(
  source: Record<string, any> = {},
  overwrite: Record<string, any> = {},
  arrayFn?: (source: unknown[], overwrite: unknown[]) => unknown[],
) {
  const ret = { ...source };
  for (const key in overwrite) {
    const sourceValue = ret[key];
    const overwriteValue = overwrite[key];

    if (Array.isArray(sourceValue) && Array.isArray(overwriteValue)) {
      if (arrayFn) {
        ret[key] = arrayFn(sourceValue, overwriteValue);
        continue;
      }
    }

    if (typeof sourceValue === 'object' && typeof overwriteValue === 'object') {
      ret[key] = mergeDeep(sourceValue, overwriteValue, arrayFn);
      continue;
    }

    ret[key] = overwriteValue;
  }
  return ret;
}

export type SelectItemKey =
  | boolean // Ignored
  | string // Lookup by key, can use dot notation for nested objects
  | (string | number)[] // Nested lookup by key, each array item is a key in the next level
  | ((item: Record<string, any>, fallback?: any) => any);

export function getPropertyFromItem(
  item: any,
  property: SelectItemKey,
  fallback?: any,
): any {
  if (property == null) return item === undefined ? fallback : item;

  if (item !== Object(item)) {
    if (typeof property !== 'function') return fallback;

    const value = property(item, fallback);

    return typeof value === 'undefined' ? fallback : value;
  }

  if (typeof property === 'string')
    return getObjectValueByPath(item, property, fallback);

  if (Array.isArray(property)) return getNestedValue(item, property, fallback);

  if (typeof property !== 'function') return fallback;

  const value = property(item, fallback);

  return typeof value === 'undefined' ? fallback : value;
}

export function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

export function getRangeArr(length: number, start = 0) {
  return Array.from({ length }, (v, k) => start + k);
}

export function deepEqual(a: any, b: any): boolean {
  if (a === b) return true;

  if (a instanceof Date && b instanceof Date && a.getTime() !== b.getTime()) {
    return false;
  }

  if (a !== Object(a) || b !== Object(b)) {
    return false;
  }
  const props = Object.keys(a);
  if (props.length !== Object.keys(b).length) {
    return false;
  }
  return props.every((p) => deepEqual(a[p], b[p]));
}

export function isObject(obj: unknown) {
  const type = typeof obj;
  return obj !== null && (type === 'object' || type === 'function');
}

export function isEmpty(target: any) {
  return target == null || target?.trim() === '';
}

export function omit<T extends object, U extends Extract<keyof T, string>>(
  obj: T,
  excludes: U[],
): Omit<T, U> {
  const ret = { ...obj };
  // biome-ignore lint/suspicious/useIterableCallbackReturn: <explanation>
  excludes.forEach((prop) => delete ret[prop]);
  return ret;
}

export const noop = () => void 0;

export function makeEventPromiseLike<T extends Event, P = any>(
  event: T,
  promise: Promise<P>,
): T & Promise<P> {
  const promiseMethods = ['then', 'catch', 'finally'] as const;

  promiseMethods.forEach((method) => {
    Object.defineProperty(event, method, {
      value: promise[method].bind(promise),
      writable: false,
      enumerable: false,
    });
  });

  return event as T & Promise<P>;
}
