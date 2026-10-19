import { InterpolationParameters, TranslateParser } from '@ngx-translate/core';
import { DefaultValue } from './translate.types';

/**
 * Determines if two objects or two values are equivalent.
 *
 * Two objects or values are considered equivalent if at least one of the following is true:
 *
 * * Both objects or values pass `===` comparison.
 * * Both objects or values are of the same type and all of their properties are equal by
 *   comparing them with `equals`.
 *
 * @param o1 Object or value to compare.
 * @param o2 Object or value to compare.
 * @returns true if arguments are equal.
 */
export function equals(o1: any, o2: any): boolean {
  if (o1 === o2) {
    return true;
  }
  if (o1 === null || o2 === null) {
    return false;
  }
  if (o1 !== o1 && o2 !== o2) {
    return true; // NaN === NaN
  }
  const t1 = typeof o1,
    t2 = typeof o2;
  let length: number, key: any, keySet: any;
  if (t1 === t2 && t1 === 'object') {
    if (Array.isArray(o1)) {
      if (!Array.isArray(o2)) {
        return false;
      }
      if ((length = o1.length) === o2.length) {
        for (key = 0; key < length; key++) {
          if (!equals(o1[key], o2[key])) {
            return false;
          }
        }
        return true;
      }
    } else {
      if (Array.isArray(o2)) {
        return false;
      }
      keySet = Object.create(null);
      for (key of Object.keys(o1)) {
        if (!equals(o1[key], o2[key])) {
          return false;
        }
        keySet[key] = true;
      }
      for (key in o2) {
        if (!(key in keySet) && typeof o2[key] !== 'undefined') {
          return false;
        }
      }
      return true;
    }
  }
  return false;
}

export function isDefined(value: unknown): boolean {
  return typeof value !== 'undefined' && value !== null;
}

export function isObject(item: unknown): item is Record<string, unknown> {
  return !!item && typeof item === 'object' && !Array.isArray(item);
}

export function mergeDeep(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  const output = Object.assign({}, target);
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach((key: string) => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = mergeDeep(target[key] as Record<string, unknown>, source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  return output;
}

export function exchangeParam(value?: string): string {
  return value?.replace(/\[\{\s*([^{}]+?)\s*\}\]/g, '{{$1}}') ?? '';
}

export function normalizeJson(json: string): string {
  return json.replace(/(')?(\w+)(')?(\s)?:/g, '"$2":').replace(/:(\s)?(')(.*?)(')/g, ':"$3"');
}

export function getDefault(
  parser: TranslateParser,
  lang: string | null,
  defaults: DefaultValue | undefined,
  interpolateParams: InterpolationParameters | undefined,
  value: string,
): string {
  if (typeof defaults === 'string') {
    let _default: string;
    try {
      defaults = JSON.parse(normalizeJson(defaults));
      if (isObject(defaults)) {
        return getDefault(parser, lang, defaults, interpolateParams, value);
      } else {
        _default = defaults ?? '';
      }
    } catch {
      _default = defaults as string;
    }
    return parser.interpolate(exchangeParam(_default), interpolateParams, { key: value, lang: lang ?? undefined }) ?? '';
  } else if (defaults) {
    let _default: string;
    const _defaults = defaults;
    if (Object.keys(_defaults).length === 0) {
      return value;
    }
    if (lang && lang in _defaults) {
      _default = _defaults[lang];
    } else {
      _default = Object.values(_defaults)[0];
    }
    return parser.interpolate(exchangeParam(_default), interpolateParams, { key: value, lang: lang ?? undefined }) ?? '';
  } else {
    return value;
  }
}
