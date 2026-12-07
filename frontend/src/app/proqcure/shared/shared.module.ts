import { NgModule } from '@angular/core';
import { KeeniconComponent } from './keenicon/keenicon.component';
import { CommonModule } from "@angular/common";
import { FilterPipe } from 'src/app/modules/common/pipe/filter.pipe';
import { NumberToWordsPipe } from 'src/app/modules/common/pipe/number-to-words.pipe';
import { StripHtmlPipe } from 'src/app/modules/common/pipe/strip-html.pipe';
import { OnlyIntDirective } from 'src/app/modules/common/directive/only-int.directive';

@NgModule({
  declarations: [
    KeeniconComponent,
    FilterPipe,
    NumberToWordsPipe,
    StripHtmlPipe
  ],
  imports: [
    CommonModule,
    OnlyIntDirective
  ],
  exports: [
    KeeniconComponent,
    FilterPipe,
    NumberToWordsPipe,
    StripHtmlPipe,
    OnlyIntDirective
  ],
  providers: [StripHtmlPipe,FilterPipe]
})
export class SharedModule {
}
