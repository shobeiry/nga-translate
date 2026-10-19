import { Directive, inject, OnInit, TemplateRef, ViewContainerRef } from '@angular/core';
import { InterpolationParameters } from '@ngx-translate/core';
import { NgaTranslateService } from './translate.service';
import { NgaTranslateOptions } from './translate.types';
import { TranslatePrefixDirective } from './translate-prefix.directive';

export class NgaTranslateBlockContext {
  constructor(public $implicit: (key: string, params?: InterpolationParameters, options?: NgaTranslateOptions) => unknown) {}
}

@Directive({ selector: '[ngaTranslateBlock]' })
export class NgaTranslateBlockDirective implements OnInit {
  private readonly template = inject<TemplateRef<NgaTranslateBlockContext>>(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private readonly translate = new NgaTranslateService();
  private readonly prefix = inject(TranslatePrefixDirective, { optional: true });

  static ngTemplateContextGuard(_directive: NgaTranslateBlockDirective, context: unknown): context is NgaTranslateBlockContext {
    return true;
  }

  ngOnInit(): void {
    this.container.createEmbeddedView(
      this.template,
      new NgaTranslateBlockContext((key, params, options) =>
        this.translate.instant(key, params, { ...options, prefix: options?.prefix ?? this.prefix?.ngaTranslatePrefix() }),
      ),
    );
  }
}
