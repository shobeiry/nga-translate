import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateLoader, provideTranslateService, TranslateNoOpLoader, TranslateService } from '@ngx-translate/core';
import { NgaTranslateBlockDirective } from './translate-block.directive';
import { NgaTranslateDefaultDirective, NgaTranslateSlotDirective, NgaTranslateSlotsComponent } from './translate-slots.component';

@Component({
  imports: [NgaTranslateBlockDirective, NgaTranslateSlotsComponent, NgaTranslateSlotDirective, NgaTranslateDefaultDirective],
  template: `
    <div *ngaTranslateBlock="let t">{{ t('missing', { name: 'Sam' }, { default: 'Hi {{name}}' }) }}</div>
    <p ngaTranslateSlots="terms" [translateDefault]="'Read {{link}}'">
      <ng-template ngaTranslateSlot="link"><a href="/terms">terms</a></ng-template>
    </p>
    <aside ngaTranslateSlots="missing-template">
      <ng-template ngaTranslateDefault><strong>Fallback template</strong></ng-template>
    </aside>
  `,
})
class TemplateComponent {}

describe('translation template helpers', () => {
  it('renders local defaults with block and slot templates', () => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ loader: provideTranslateLoader(() => new TranslateNoOpLoader()) })],
    });
    const core = TestBed.inject(TranslateService);
    core.use('en');
    const fixture = TestBed.createComponent(TemplateComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('div').textContent).toBe('Hi Sam');
    expect(fixture.nativeElement.querySelector('p').textContent.trim()).toBe('Read terms');
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/terms');
    expect(fixture.nativeElement.querySelector('aside strong').textContent).toBe('Fallback template');
    core.set('terms', 'Open {{link}} now', 'en');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p').textContent.trim()).toBe('Open terms now');
  });
});
