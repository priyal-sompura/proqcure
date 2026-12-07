import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { HorizontalComponent } from './horizontal/horizontal.component';

const routes: Routes = [
  {
    path: '',
    component: HorizontalComponent,
    // children: [
    //   {
    //     path: 'horizontal',
    //     component: HorizontalComponent,
    //   },
    //   {
    //     path: 'vertical',
    //     component: VerticalComponent,
    //   },
    //   { path: '', redirectTo: 'horizontal', pathMatch: 'full' },
    //   { path: '**', redirectTo: 'horizontal', pathMatch: 'full' },
    // ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class WizardsRoutingModule {}
