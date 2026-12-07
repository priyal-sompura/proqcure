import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MemberComponent } from './member.component';
import { WorkComponent } from './work/work.component';
import { PersonalComponent } from './personal/personal.component';
import { DetailsComponent } from './details/details.component';
const routes: Routes = [
  {
    path: ':id',
    component: DetailsComponent,
    children: [
      {
        path: 'personal',
        component: PersonalComponent,
      },
      {
        path: 'work',
        component: WorkComponent,
      },
      { path: '', redirectTo: '', pathMatch: 'full' },
      { path: '**', redirectTo: '', pathMatch: 'full' },
    ],
  },
  {
    path: '',
    component: MemberComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MemberRoutingModule { }