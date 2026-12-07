import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SetUpComponent } from './set-up.component';
import { DepartmentComponent } from './department/department.component';
import { DesignationComponent } from './designation/designation.component';
import { WorkAddressComponent } from './work-address/work-address.component';
import { MemberTypeComponent } from './member-type/member-type.component';
import { TaxClassComponent } from './tax-class/tax-class.component';
import { ProductSpecificationComponent } from './product-specification/product-specification.component';
import { CurrencyConvertorComponent } from './currency-convertor/currency-convertor.component';

const routes: Routes = [
  {
    path: '',
    component: SetUpComponent,
    children: [
      {
        path: 'department',
        component: DepartmentComponent,
      },
      {
        path: 'designation',
        component: DesignationComponent,
      },
      {
        path: 'work-address',
        component: WorkAddressComponent,
      },
      {
        path: 'member-type',
        component: MemberTypeComponent,
      },
      {
        path: 'tax-class',
        component: TaxClassComponent,
      },
      {
        path: 'product-specification',
        component: ProductSpecificationComponent,
      },
      {
        path: 'Currency-Convertor',
        component: CurrencyConvertorComponent,
      },
      { path: '', redirectTo: 'department', pathMatch: 'full' },
      { path: '**', redirectTo: 'department', pathMatch: 'full' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SetUpRoutingModule { }
