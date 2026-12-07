import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { OrganizationComponent } from './organization.component';
import { OrganizationGuard } from '../auth/services/organization.guard';
import { DetailsComponent } from './member/details/details.component';
import { PersonalComponent } from './member/personal/personal.component';
import { WorkComponent } from './member/work/work.component';
import { SupplierOverviewComponent } from './supplier-overview/supplier-overview.component';
import { CustomerOverviewComponent } from './customer-overview/customer-overview.component';
import { DocumentsComponent } from './documents/documents.component';
import { ArtifactGuard } from '../auth/services/artifact.guard';

const routes: Routes = [
  {
    path: 'add',
    loadChildren: () =>
      import('../wizards/wizards.module').then((m) => m.WizardsModule),
    data: { layout: 'light-header' },
  },
  {
    path: ':id/member',
    data: { parent: 'organization',childern:['members','supplier-members']},
    canActivate: [ArtifactGuard],
    loadChildren: () =>
      import('./member/member.module').then((m) => m.MemberModule)
  },
  {
    path: ':id/userProfile/:id',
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
      { path: '', redirectTo: 'personal', pathMatch: 'full' },
      { path: '**', redirectTo: 'personal', pathMatch: 'full' },
    ],
  },
  {
    path: ':id',
    component: OrganizationComponent,
    children: [
      {
        path: 'supplier-overview',
        component: SupplierOverviewComponent,
        data: { layout: 'dark-header',parent: 'organization',childern:'supplier-overview' },
        canActivate: [ArtifactGuard],
      },
      {
        path: 'members',
        data: { parent: 'organization',childern:['members','supplier-members']},
        canActivate: [ArtifactGuard],
        loadChildren: () =>
          import('./member/member.module').then((m) => m.MemberModule)
      },
      {
        path: 'documents',
        component: DocumentsComponent,
        data: { parent: 'organization',childern:['documents','supplier-documents'] },
        canActivate: [ArtifactGuard],
      },
      {
        path: 'set-up',
        loadChildren: () => import('../set-up/set-up.module').then((m) => m.SetUpModule),
        data: { parent: 'organization',childern:['set-up','supplier-set-up'] },
        canActivate: [ArtifactGuard],
      },
      {
        path: 'customer-overview',
        component: CustomerOverviewComponent,
        data: { layout: 'dark-header',parent: 'organization',childern:'customer-overview' },
        canActivate: [ArtifactGuard],
      },
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrganizationRoutingModule { }