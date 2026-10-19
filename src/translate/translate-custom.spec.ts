import { TestBed } from '@angular/core/testing';
import {
  InterpolateFunction,
  InterpolationContext,
  InterpolationParameters,
  MissingTranslationHandler,
  MissingTranslationHandlerParams,
  provideMissingTranslationHandler,
  provideTranslateLoader,
  provideTranslateParser,
  provideTranslateService,
  TranslateNoOpLoader,
  TranslateParser,
  TranslateService,
} from '@ngx-translate/core';
import { NgaTranslateService } from './translate.service';

class ContextParser extends TranslateParser {
  interpolate(expr: InterpolateFunction | string, params?: InterpolationParameters, context?: InterpolationContext): string {
    const value = typeof expr === 'function' ? expr(params, context) : expr;
    return `${context?.key}:${context?.lang}:${value}`;
  }
}

class TestMissingHandler extends MissingTranslationHandler {
  handle(params: MissingTranslationHandlerParams): string {
    return `missing:${params.key}`;
  }
}

describe('custom Core providers', () => {
  it('passes key and language context to a custom parser and preserves the missing handler', () => {
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService({
          loader: provideTranslateLoader(() => new TranslateNoOpLoader()),
          parser: provideTranslateParser(ContextParser),
          missingTranslationHandler: provideMissingTranslationHandler(TestMissingHandler),
        }),
      ],
    });
    TestBed.inject(TranslateService).use('en');
    const nga = TestBed.inject(NgaTranslateService);
    expect(nga.instant('absent')).toBe('missing:absent');
    expect(nga.instant('absent', undefined, { default: 'Fallback' })).toBe('absent:en:Fallback');
  });
});
