import { Routes } from '@angular/router';
import { OrganizationGuard } from '../modules/auth/services/organization.guard';
import { ArtifactGuard } from '../modules/auth/services/artifact.guard';

const Routing: Routes = [
  {
    path: 'home',
    loadChildren: () => import('../modules/home/home.module').then((m) => m.HomeModule),
  },
  {
    path: 'dashboard',
    loadChildren: () => import('./dashboard/dashboard.module').then((m) => m.DashboardModule),
  },
  {
    path: 'organization',
    data: { childern: 'organization' },
    // canActivate: [ArtifactGuard],
    loadChildren: () =>
      import('../modules/organization/organization.module').then((m) => m.OrganizationModule),
  },
  {
    path: 'access-management',
    canActivate: [ArtifactGuard],
    data: { childern: ['access-management','supplier-access-management'] },
    loadChildren: () =>
      import('../modules/organization/accessibility/accessibility.module').then((m) => m.AccessibilityModule),
  },
  {
    path: 'delivery-order',
    canActivate: [OrganizationGuard,ArtifactGuard],
    data: { childern: 'delivery-order' },
    loadChildren: () =>
      import('../modules/supplier-do/supplier-do.module').then((m) => m.SupplierDoModule),
  },
  {
    path: 'projects',
    data: { childern: 'projects' },
    canActivate: [ArtifactGuard],
    loadChildren: () =>
      import('../modules/projects/projects.module').then((m) => m.ProjectsModule),
  },
  {
    path: 'boq',
    loadChildren: () =>
      import('../modules/boq/boq.module').then((m) => m.BoqModule),
  },
  {
    path: 'inquiry',
    loadChildren: () =>
      import('../modules/inquiry/inquiry.module').then((m) => m.InquiryModule),
  },
  {
    path: 'customer-quotation',
    loadChildren: () =>
      import('../modules/customer-quotation/customer-quotation.module').then((m) => m.CustomerQuotationModule)
  },

  {
    path: 'catlog',
    data: { childern: 'catlog' },
    canActivate: [ArtifactGuard],
    loadChildren: () =>
      import('../modules/catlog/catlog.module').then((m) => m.CatlogModule),
  },
  {
    path: 'material-requisition',
    loadChildren: () =>
      import('../modules/materialrequisition/materialrequisition.module').then((m) => m.MaterialrequisitionModule),
  },
  {
    path: 'purchase-orders',
    loadChildren: () =>
      import('../modules/purchase-orders/purchase-orders.module').then((m) => m.PurchaseOrdersModule),
  },
  {
    path: 'purchase-Orders',
    loadChildren: () =>
      import('../modules/supplier-purchase-order/supplier-purchase-order.module').then((m) => m.SupplierPurchaseOrderModule),
  },
  {
    path: 'delivery-invoice',
    loadChildren: () =>
      import('../modules/delivery-invoice/delivery-invoice.module').then((m) => m.DeliveryInvoiceModule),
    data: { parent: 'delivery-invoice', childern: 'do-approval' },
    canActivate: [ArtifactGuard],
  },
  {
    path: 'invoice',
    loadChildren: () =>
      import('../modules/customer-invoice/customer-invoice.module').then((m) => m.CustomerInvoiceModule),
  },
  {
    path: 'do-invoice',
    loadChildren: () =>
      import('../modules/supplier-invoice/supplier-invoice.module').then((m) => m.SupplierInvoiceModule),
    data: { childern: 'invoice' },
    canActivate: [ArtifactGuard],
  },
  {
    path: 'reset-password',
    loadChildren: () =>
      import('../modules/reset-password/reset-password.module').then((m) => m.ResetPasswordModule),
  },
  {
    path: 'supplier-inquiry',
    loadChildren: () =>
      import('../modules/supplier-inquiry/supplier-inquiry.module').then((m) => m.SupplierInquiryModule),
  },
  {
    path: 'builder',
    loadChildren: () => import('./builder/builder.module').then((m) => m.BuilderModule),
  },
  {
    path: 'crafted/account',
    loadChildren: () => import('../modules/account/account.module').then((m) => m.AccountModule),
    // data: { layout: 'dark-header' },
  },
  {
    path: 'suggestions',
    loadChildren: () =>
      import('../modules/suggestions/suggestions.module').then((m) => m.SuggestionsModule),
  },
  {
    path: 'crafted/pages/wizards',
    loadChildren: () => import('../modules/wizards/wizards.module').then((m) => m.WizardsModule),
    // data: { layout: 'light-header' },
  },
  {
    path: 'add-supplier',
    loadChildren: () => import('../modules/add-supplier/add-supplier.module').then((m) => m.AddSupplierModule),
    data: { childern: 'add-supplier' },
    canActivate: [ArtifactGuard],
  },
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'error/404',
  },
];

export { Routing };
