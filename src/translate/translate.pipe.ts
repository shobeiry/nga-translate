import { ChangeDetectorRef, inject, OnDestroy, Pipe, PipeTransform, Signal } from '@angular/core';
import { InterpolationParameters, TranslateService, Translation } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { TranslatePrefixDirective } from './translate-prefix.directive';
import { NgaTranslateService } from './translate.service';
import { DefaultObject, DefaultValue, NgaTranslatePipeOptions, Params } from './translate.types';
import { equals, normalizeJson } from './util';

@Pipe({ name: 'ngaTranslate', pure: false })
export class TranslatePipe implements PipeTransform, OnDestroy {
  private readonly translate = new NgaTranslateService();
  private readonly core = inject(TranslateService);
  private readonly ref = inject(ChangeDetectorRef);
  private readonly prefix = inject(TranslatePrefixDirective, { optional: true });
  private value: Translation = '';
  private currentKey: string | DefaultObject | null | undefined;
  private currentDefault?: DefaultValue | NgaTranslatePipeOptions;
  private currentParams?: Params;
  private currentPrefix?: string | null;
  private translationSignal?: Signal<Translation>;
  private lastSignalValue: Translation;
  private subscription?: Subscription;
  private readonly prefixSubscription = this.prefix?.onPrefixChange.subscribe(() => {
    this.currentKey = undefined;
    this.ref.markForCheck();
  });

  transform(query: string | null | undefined, options?: NgaTranslatePipeOptions): Translation;
  transform(query: string, defaults?: DefaultValue, params?: Params): Translation;
  transform(defaults: DefaultObject, params?: Params): Translation;
  transform(
    query: string | DefaultObject | null | undefined,
    defaults?: DefaultValue | NgaTranslatePipeOptions,
    params?: Params,
  ): Translation {
    if (query == null || query === '') {
      return '';
    }

    const prefix = this.prefix?.ngaTranslatePrefix();
    if (
      equals(query, this.currentKey) &&
      equals(defaults, this.currentDefault) &&
      equals(params, this.currentParams) &&
      prefix === this.currentPrefix
    ) {
      return this.readValue();
    }

    this.currentKey = query;
    this.currentDefault = defaults;
    this.currentParams = params;
    this.currentPrefix = prefix;
    this.subscription?.unsubscribe();
    this.translationSignal = undefined;

    const options = isPipeOptions(defaults) ? defaults : { default: typeof query === 'string' ? defaults : query };
    const parameters = toParams(options.params ?? (typeof query === 'string' ? params : defaults));

    // When the provided key is not a string—that is, when a translations object has been passed as the input.
    if (typeof query !== 'string') {
      this.value = this.translate.instant('', parameters, { default: query });
      this.subscription = this.core.onTranslationRefresh.subscribe(() => {
        this.value = this.translate.instant('', parameters, { default: query });
        this.ref.markForCheck();
      });
      return this.value;
    }

    const resolved = { ...options, prefix: options.prefix ?? prefix };
    this.translationSignal = this.translate.translate(query, parameters, resolved);
    this.lastSignalValue = this.translationSignal();
    this.value = this.lastSignalValue;

    this.subscription = this.translate.stream(query, parameters, resolved).subscribe(value => {
      this.value = value;
      this.ref.markForCheck();
    });

    return this.readValue();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.prefixSubscription?.unsubscribe();
  }

  private readValue(): Translation {
    if (this.translationSignal) {
      const current = this.translationSignal();
      if (!Object.is(current, this.lastSignalValue)) {
        this.lastSignalValue = current;
        this.value = current;
      }
    }
    return this.value;
  }
}

function isPipeOptions(value: unknown): value is NgaTranslatePipeOptions {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    ('default' in value || 'params' in value || 'lang' in value || 'prefix' in value)
  );
}

function toParams(params: unknown): InterpolationParameters | undefined {
  if (typeof params === 'string' && params.length) {
    try {
      return JSON.parse(normalizeJson(params)) as InterpolationParameters;
    } catch {
      throw new SyntaxError(`Wrong parameter in TranslatePipe. Expected a valid object, received: ${params}`);
    }
  }
  return params !== null && typeof params === 'object' && !Array.isArray(params) ? params : undefined;
}
