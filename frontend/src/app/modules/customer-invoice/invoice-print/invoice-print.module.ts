import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { InvoicePrintComponent } from './invoice-print.component';
import { ModalsModule } from 'src/app/proqcure/partials';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { CustomerInvoiceRoutingModule } from '../customer-invoice-routing.module';





@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ModalsModule,
    NgbTooltipModule,
    FormsModule,
    CustomerInvoiceRoutingModule
  ]
})
export class InvoicePrintModule { }
