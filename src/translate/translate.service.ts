import { computed, inject, Injectable, Signal } from '@angular/core';
import { InterpolationParameters, TranslateParser, TranslateService } from '@ngx-translate/core';
import { EMPTY, filter, map, merge, Observable, startWith, switchMap } from 'rxjs';
import { getTranslateKey } from './translate-key';
import { NgaTranslateOptions } from './translate.types';
import { getDefault } from './util';

/** Adds local defaults and prefixes while leaving language storage and loading to ngx-translate. */
@Injectable({ providedIn: 'root' })
export class NgaTranslateService {
  private readonly core = inject(TranslateService);
  private readonly parser = inject(TranslateParser);

  instant(key: string | string[], params?: InterpolationParameters, options: NgaTranslateOptions | string = {}): unknown {
    options = this.options(options);
    const resolvedKey = this.keys(key, options.prefix);

    return this.resolve(resolvedKey, this.core.instant(resolvedKey, params, options.lang), params, options);
  }

  get(key: string | string[], params?: InterpolationParameters, options: NgaTranslateOptions | string = {}): Observable<unknown> {
    options = this.options(options);
    const resolvedKey = this.keys(key, options.prefix);

    return this.core.get(resolvedKey, params, options.lang).pipe(map(value => this.resolve(resolvedKey, value, params, options)));
  }

  getAsync(key: string | string[], params?: InterpolationParameters, options: NgaTranslateOptions | string = {}): Promise<unknown> {
    options = this.options(options);
    const resolvedKey = this.keys(key, options.prefix);

    return this.core.getAsync(resolvedKey, params, options.lang).then(value => this.resolve(resolvedKey, value, params, options));
  }

  stream(key: string | string[], params?: InterpolationParameters, options: NgaTranslateOptions | string = {}): Observable<unknown> {
    options = this.options(options);
    const languageChanges = options.lang ? this.core.onTranslationChange.pipe(filter(event => event.lang === options.lang)) : EMPTY;

    return merge(this.core.onTranslationRefresh, languageChanges).pipe(
      startWith(undefined),
      switchMap(() => this.get(key, params, options)),
    );
  }

  translate(
    key: string | string[] | (() => string | string[]),
    params?: InterpolationParameters | (() => InterpolationParameters | undefined),
    options: NgaTranslateOptions | string = {},
  ): Signal<unknown> {
    options = this.options(options);
    const coreValue = this.core.translate(() => this.keys(typeof key === 'function' ? key() : key, options.prefix), params, options.lang);

    return computed(() => {
      const currentKey = this.keys(typeof key === 'function' ? key() : key, options.prefix);
      const currentParams = typeof params === 'function' ? params() : params;
      return this.resolve(currentKey, coreValue(), currentParams, options);
    });
  }

  private resolve(
    key: string | string[],
    value: unknown,
    params: InterpolationParameters | undefined,
    options: NgaTranslateOptions,
  ): unknown {
    if (Array.isArray(key)) {
      const values = value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
      return Object.fromEntries(key.map(item => [item, this.resolve(item, values[item], params, options)]));
    }

    if (options.default === undefined || this.core.hasTranslationKey(key, options.lang)) {
      return value;
    }

    return getDefault(this.parser, options.lang ?? this.core.getCurrentLang() ?? this.core.getFallbackLang(), options.default, params, key);
  }

  private options(options: NgaTranslateOptions | string): NgaTranslateOptions {
    return typeof options === 'string' ? { lang: options } : options;
  }

  private keys(key: string | string[], prefix: string | null | undefined): string | string[] {
    return Array.isArray(key) ? key.map(item => getTranslateKey(item, prefix)) : getTranslateKey(key, prefix);
  }
}

/** Signal translation helper for use in an Angular injection context. */
export function ngaTranslate(
  key: string | string[] | (() => string | string[]),
  params?: InterpolationParameters | (() => InterpolationParameters | undefined),
  options: NgaTranslateOptions | string = {},
): Signal<unknown> {
  return new NgaTranslateService().translate(key, params, options);
}
