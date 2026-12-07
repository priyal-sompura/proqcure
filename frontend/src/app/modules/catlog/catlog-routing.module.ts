import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProductComponent } from './product/product.component';
import { AddProductComponent } from './add-product/add-product.component';
import { CategoriesComponent } from './categories/categories.component';
import { ArtifactGuard } from '../auth/services/artifact.guard';

const routes: Routes = [
  {
    path: 'products',
    component: ProductComponent,
    data: {parent: 'catlog',childern:['products','supplier-products']},
    canActivate: [ArtifactGuard],
  },
  {
    path: 'products/add',
    component: AddProductComponent,
    data: {parent: 'catlog',childern:['products','supplier-products']},
    canActivate: [ArtifactGuard],
  },
  {
    path: 'products/:id',
    component: AddProductComponent,
    data: {parent: 'catlog',childern:['products','supplier-products']},
    canActivate: [ArtifactGuard],
  },
  {
    path: 'categories',
    component: CategoriesComponent,
    data: {parent: 'catlog',childern:['categories','suppplier-categories']},
    canActivate: [ArtifactGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CatlogRoutingModule { }
