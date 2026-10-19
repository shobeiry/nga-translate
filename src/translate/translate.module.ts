import { NgModule } from '@angular/core';
import { TranslateDirective } from './translate.directive';
import { TranslatePipe } from './translate.pipe';
import { TranslatePrefixDirective } from './translate-prefix.directive';
import { NgaTranslateBlockDirective } from './translate-block.directive';
import { NgaTranslateDefaultDirective, NgaTranslateSlotDirective, NgaTranslateSlotsComponent } from './translate-slots.component';

@NgModule({
  imports: [
    TranslatePrefixDirective,
    TranslateDirective,
    TranslatePipe,
    NgaTranslateBlockDirective,
    NgaTranslateSlotsComponent,
    NgaTranslateSlotDirective,
    NgaTranslateDefaultDirective,
  ],
  exports: [
    TranslateDirective,
    TranslatePipe,
    TranslatePrefixDirective,
    NgaTranslateBlockDirective,
    NgaTranslateSlotsComponent,
    NgaTranslateSlotDirective,
    NgaTranslateDefaultDirective,
  ],
})
export class NgaTranslateModule {}
