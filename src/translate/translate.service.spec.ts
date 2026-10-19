import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateLoader, provideTranslateService, TranslateNoOpLoader, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { ngaTranslate, NgaTranslateService } from './translate.service';

describe('NgaTranslateService', () => {
  let core: TranslateService;
  let nga: NgaTranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ loader: provideTranslateLoader(() => new TranslateNoOpLoader()) })],
    });
    core = TestBed.inject(TranslateService);
    nga = TestBed.inject(NgaTranslateService);
    core.use('fa');
  });

  it('keeps an existing translation even when it equals the key or is empty', () => {
    core.set('Save', 'Save', 'fa');
    core.set('Empty', '', 'fa');
    expect(nga.instant('Save', undefined, { default: 'ذخیره' })).toBe('Save');
    expect(nga.instant('Empty', undefined, { default: 'پیش‌فرض' })).toBe('');
  });

  it('interpolates every placeholder in the local default, including an empty default', () => {
    expect(
      nga.instant(
        'missing',
        { first: 'A', second: 'B' },
        {
          default: '[{ first }] [{ second }] [{{first}}]',
        },
      ),
    ).toBe('A B [A]');
    expect(nga.instant('missing', undefined, { default: '' })).toBe('');
  });

  it('uses the entire fallback chain and observes updates to a fallback language', async () => {
    core.setTranslation('fr', { Save: 'Enregistrer' });
    await firstValueFrom(core.setFallbackLangs(['en', 'fr']));
    expect(nga.instant('Save', undefined, { default: 'ذخیره' })).toBe('Enregistrer');
    const values: unknown[] = [];
    const subscription = nga.stream('Save', undefined, { default: 'ذخیره' }).subscribe(value => values.push(value));
    core.set('Save', 'Sauvegarder', 'fr');
    expect(values.at(-1)).toBe('Sauvegarder');
    subscription.unsubscribe();
  });

  it('provides observable, promise, signal and language-specific lookups', async () => {
    core.setTranslation('en', { hello: 'Hello {{name}}' });
    expect(await firstValueFrom(nga.get('hello', { name: 'Sam' }, 'en'))).toBe('Hello Sam');
    expect(await nga.getAsync('missing', undefined, { default: 'جایگزین' })).toBe('جایگزین');
    const name = signal('Sam');
    const translated = nga.translate('hello', () => ({ name: name() }), { lang: 'en', default: 'Fallback' });
    expect(translated()).toBe('Hello Sam');
    name.set('Sara');
    expect(translated()).toBe('Hello Sara');
  });

  it('refreshes a stream for an explicitly requested language', () => {
    core.setTranslation('de', { title: 'Alt' });
    const values: unknown[] = [];
    const subscription = nga.stream('title', undefined, 'de').subscribe(value => values.push(value));
    core.set('title', 'Neu', 'de');
    expect(values.at(-1)).toBe('Neu');
    subscription.unsubscribe();
  });

  it('updates a default-backed signal when the active language changes', () => {
    const translated = nga.translate('missing', undefined, { default: { en: 'Users', fa: 'کاربران' } });
    expect(translated()).toBe('کاربران');
    core.use('en');
    expect(translated()).toBe('Users');
    core.set('missing', 'Members', 'en');
    expect(translated()).toBe('Members');
  });

  it('offers an injection-context translation function with defaults', () => {
    const translated = TestBed.runInInjectionContext(() => ngaTranslate('missing', undefined, { default: 'Fallback' }));
    expect(translated()).toBe('Fallback');
  });

  it('handles arrays of keys with prefix and per-key missing defaults', async () => {
    core.setTranslation('fa', { section: { first: 'اول' } });
    const options = { prefix: 'section.', default: 'پیش‌فرض' };
    const expected = { 'section.first': 'اول', 'section.second': 'پیش‌فرض' };
    expect(nga.instant(['first', 'second'], undefined, options)).toEqual(expected);
    expect(await firstValueFrom(nga.get(['first', 'second'], undefined, options))).toEqual(expected);
    expect(await nga.getAsync(['first', 'second'], undefined, options)).toEqual(expected);
    expect(nga.translate(['first', 'second'], undefined, options)()).toEqual(expected);
  });
});
