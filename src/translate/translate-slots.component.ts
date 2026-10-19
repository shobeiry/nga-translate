import { Component, computed, contentChild, contentChildren, Directive, inject, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { InterpolationParameters, TranslateService } from '@ngx-translate/core';
import { NgaTranslateService } from './translate.service';
import { DefaultValue } from './translate.types';
import { TranslatePrefixDirective } from './translate-prefix.directive';
import { getTranslateKey } from './translate-key';

@Directive({ selector: 'ng-template[ngaTranslateSlot]' })
export class NgaTranslateSlotDirective {
  readonly name = input.required<string>({ alias: 'ngaTranslateSlot' });
  readonly template = inject(TemplateRef);
}

@Directive({ selector: 'ng-template[ngaTranslateDefault]' })
export class NgaTranslateDefaultDirective {
  readonly template = inject(TemplateRef);
}

interface SlotPart {
  id: string;
  text?: string;
  template?: TemplateRef<unknown>;
}

@Component({
  selector: '[ngaTranslateSlots]',
  imports: [NgTemplateOutlet],
  template: `
    @for (part of parts(); track part.id) {
      @if (part.template) {
        <ng-container [ngTemplateOutlet]="part.template" />
      } @else {
        <ng-container>{{ part.text }}</ng-container>
      }
    }
  `,
})
export class NgaTranslateSlotsComponent {
  readonly translate = new NgaTranslateService();
  readonly core = inject(TranslateService);
  readonly prefix = inject(TranslatePrefixDirective, { optional: true });
  readonly slots = contentChildren(NgaTranslateSlotDirective);
  readonly defaultTemplate = contentChild(NgaTranslateDefaultDirective);
  readonly marker = `\uE000${Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)}\uE000`;

  readonly key = input.required<string>({ alias: 'ngaTranslateSlots' });
  readonly translateParams = input<InterpolationParameters>();
  readonly translateDefault = input<DefaultValue>();
  readonly translateLang = input<string>();

  protected readonly parts = computed<SlotPart[]>(() => {
    const defaultTemplate = this.defaultTemplate();
    const resolvedKey = getTranslateKey(this.key(), this.prefix?.ngaTranslatePrefix());

    if (defaultTemplate && this.translateDefault() === undefined && !this.core.hasTranslationKey(resolvedKey, this.translateLang())) {
      return [{ id: 'default', template: defaultTemplate.template }];
    }

    const slots = this.slots();
    const params: InterpolationParameters = { ...this.translateParams() };
    const names = new Set<string>();

    for (const [index, slot] of slots.entries()) {
      const name = slot.name();

      if (names.has(name)) {
        throw new Error(`Duplicate ngaTranslateSlot "${name}".`);
      }

      if (name in params) {
        throw new Error(`ngaTranslateSlot "${name}" is also passed in translateParams.`);
      }

      names.add(name);
      params[name] = `${this.marker}${index}${this.marker}`;
    }

    const result = this.translate.instant(this.key(), params, {
      default: this.translateDefault(),
      prefix: this.prefix?.ngaTranslatePrefix(),
      lang: this.translateLang(),
    });

    const occurrences = new Map<string, number>();

    return (typeof result === 'string' ? result : this.key()).split(this.marker).flatMap<SlotPart>((chunk, index) => {
      if (index % 2 === 0) {
        return chunk ? [{ id: `text:${index}`, text: chunk }] : [];
      }

      const slot = slots[Number(chunk)];
      const name = slot.name();
      const occurrence = occurrences.get(name) ?? 0;
      occurrences.set(name, occurrence + 1);

      return [{ id: `slot:${name}:${occurrence}`, template: slot.template }];
    });
  });
}
