import { AfterViewInit, Directive, effect, ElementRef, inject, input, OnDestroy, Renderer2, SecurityContext, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { InterpolationParameters, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { TranslatePrefixDirective } from './translate-prefix.directive';
import { NgaTranslateService } from './translate.service';
import { DefaultValue } from './translate.types';

@Directive({ selector: '[ngaTranslate]' })
export class TranslateDirective implements AfterViewInit, OnDestroy {
  readonly ngaTranslate = input<string | null>();
  readonly translateValues = input<InterpolationParameters>();
  readonly translateParams = input<InterpolationParameters>();
  readonly translateDefault = input<DefaultValue>();
  readonly translateLang = input<string>();
  readonly translateHtml = input(false);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly translate = new NgaTranslateService();
  private readonly translateCore = inject(TranslateService);
  private readonly prefix = inject(TranslatePrefixDirective, { optional: true });
  private readonly ready = signal(false);
  private readonly refresh = signal(0);
  private initialDefault = '';
  private request?: Subscription;
  private readonly refreshSubscription = this.translateCore.onTranslationRefresh.subscribe(() => this.refresh.update(value => value + 1));
  private readonly renderEffect = effect(() => {
    if (!this.ready()) {
      return;
    }

    this.refresh();

    const key = this.ngaTranslate();
    const params = this.translateParams() ?? this.translateValues();
    const options = {
      default: this.translateDefault() ?? this.initialDefault,
      prefix: this.prefix?.ngaTranslatePrefix(),
      lang: this.translateLang(),
    };

    this.request?.unsubscribe();

    if (!key) {
      this.write(this.translate.instant('', params, options));
      return;
    }

    this.write(this.translate.instant(key, params, options));
    this.request = this.translate.stream(key, params, options).subscribe(value => this.write(value));
  });

  ngAfterViewInit(): void {
    this.initialDefault = this.element.nativeElement.textContent;
    this.ready.set(true);
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    this.refreshSubscription.unsubscribe();
    this.renderEffect.destroy();
  }

  private write(value: unknown): void {
    let text = '';

    if (typeof value === 'string') {
      text = value;
    } else if (value !== undefined) {
      text = JSON.stringify(value);
    }

    if (this.translateHtml()) {
      this.renderer.setProperty(this.element.nativeElement, 'innerHTML', this.sanitizer.sanitize(SecurityContext.HTML, text) ?? '');
    } else {
      this.renderer.setProperty(this.element.nativeElement, 'textContent', text);
    }
  }
}
