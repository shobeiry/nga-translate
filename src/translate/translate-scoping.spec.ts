import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideChildTranslateService,
  provideTranslateLoader,
  provideTranslateService,
  TranslateNoOpLoader,
  TranslateService,
} from '@ngx-translate/core';
import { TranslatePipe } from './translate.pipe';
import { NgaTranslateService } from './translate.service';

@Component({
  imports: [TranslatePipe],
  providers: [provideChildTranslateService(), NgaTranslateService],
  template: `{{ 'label' | ngaTranslate: 'Default' }}`,
})
class ChildComponent {
  readonly core = inject(TranslateService);
  readonly nga = inject(NgaTranslateService);
}

@Component({
  imports: [TranslatePipe],
  providers: [provideTranslateService({ loader: provideTranslateLoader(() => new TranslateNoOpLoader()) }), NgaTranslateService],
  template: `{{ 'label' | ngaTranslate: 'Default' }}`,
})
class IsolatedComponent {
  readonly core = inject(TranslateService);
  readonly nga = inject(NgaTranslateService);
}

describe('scoped translation services', () => {
  it('uses the child translations for the pipe and injected wrapper', () => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ loader: provideTranslateLoader(() => new TranslateNoOpLoader()) })],
    });
    const root = TestBed.inject(TranslateService);
    root.use('en');
    root.set('label', 'Root', 'en');
    const fixture = TestBed.createComponent(ChildComponent);
    fixture.componentInstance.core.set('label', 'Child', 'en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Child');
    expect(fixture.componentInstance.nga.instant('label')).toBe('Child');
  });

  it('does not read translations from the root when isolated', () => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ loader: provideTranslateLoader(() => new TranslateNoOpLoader()) })],
    });
    const root = TestBed.inject(TranslateService);
    root.use('en');
    root.set('label', 'Root', 'en');
    const fixture = TestBed.createComponent(IsolatedComponent);
    fixture.componentInstance.core.use('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Default');
    expect(fixture.componentInstance.nga.instant('label', undefined, { default: 'Default' })).toBe('Default');
  });
});
