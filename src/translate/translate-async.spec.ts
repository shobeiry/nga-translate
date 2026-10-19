import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateLoader, provideTranslateService, TranslateLoader, TranslateService, TranslationObject } from '@ngx-translate/core';
import { Observable, Subject } from 'rxjs';
import { TranslatePipe } from './translate.pipe';

class DeferredLoader extends TranslateLoader {
  readonly result = new Subject<TranslationObject>();
  getTranslation(_lang: string): Observable<TranslationObject> {
    return this.result;
  }
}

@Component({
  imports: [TranslatePipe],
  template: `{{ 'greeting' | ngaTranslate: 'Fallback' }}`,
})
class AsyncComponent {}

describe('asynchronous pipe loading', () => {
  it('keeps the language request alive until its translation arrives', () => {
    const loader = new DeferredLoader();
    TestBed.configureTestingModule({ providers: [provideTranslateService({ loader: provideTranslateLoader(() => loader) })] });
    TestBed.inject(TranslateService).use('en');
    const fixture = TestBed.createComponent(AsyncComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Fallback');
    loader.result.next({ greeting: 'Hello' });
    loader.result.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('Hello');
  });
});
