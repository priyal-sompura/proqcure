import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';

const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root'
})
export class DeliveryOrderService extends QpmsBaseService {


  getDeliveryOrders(searchText?: any, ordering?: any, all_result?: Boolean): Observable<any> {
    let params = `?organization_id=${this.org()}&use_type=do-supplier`;
    if (searchText) {
        params += `&search=${searchText}`;
    }
    if (ordering) {
        params += `&ordering=${ordering}`;
    }
    if (all_result) {
        params += `&all_result=${all_result}`;
    }
    return this.get(`delivery-order/${params}`);
}

retriveDeliveryOrdersItems(poId:any){
  return this.get(`delivery-order-item/?organization_id=${this.org()}&purchase_order=${poId}`);
}

getInvoicesItems(Id:any, searchText?: any){
  let params = `?organization_id=${this.org()}&invoice_id=${Id}`;
  if (searchText) {
    params += `&search=${searchText}`;
  }
  return this.get(`invoice-item/${params}`);
}

retriveCDeliveryOrdersItems(poId:any, searchText?: any){
  let params = `?organization_id=${this.org()}&delivery_id=${poId}`;
  if (searchText) {
    params += `&search=${searchText}`;
  }
  return this.get(`delivery-order-item/${params}`);
} 


//purchase order

retrivePurchaseOrder(Id: any) {
  return this.get(`supplier/purchase-order/${Id}/?organization_id=${this.org()}`);
}

// create do 

createDeliveryOrder(body: any): Observable<any> {
  return this.post(`delivery-order/?organization_id=${this.org()}`, body);
}

getDeliveryOrderbyPo(body: any): Observable<any> {
  return this.post(`purchase-order/invoice/?organization_id=${this.org()}`, body);
}

// create invoice
createInvoice(body: any): Observable<any> {
  return this.post(`invoice/?organization_id=${this.org()}`, body);
}

getInvoice(searchText?: any, ordering?: any, all_result?: Boolean): Observable<any> {
  let params = `?organization_id=${this.org()}`;
  if (searchText) {
      params += `&search=${searchText}`;
  }
  if (ordering) {
      params += `&ordering=${ordering}`;
  }
  if (all_result) {
      params += `&all_result=${all_result}`;
  }
  return this.get(`invoice/${params}`);
}

RetriveSupplierInvoice(Id: any): Observable<any> {
  return this.get(`invoice/${Id}/?organization_id=${this.org()}`);
}

getCInvoice(searchText?: any, ordering?: any, all_result?: Boolean): Observable<any> {
  let params = `?organization_id=${this.org()}`;
  if (searchText) {
      params += `&search=${searchText}`;
  }
  if (ordering) {
      params += `&ordering=${ordering}`;
  }
  if (all_result) {
      params += `&all_result=${all_result}`;
  }
  return this.get(`customer/invoice/${params}`);
}

RetriveInvoice(Id: any, searchText?: any): Observable<any> {
  let params = `?organization_id=${this.org()}`;

  if (searchText) {
    params += `&search=${searchText}`;
  }
   return this.get(`customer/invoice/${Id}/${params}`);
}
}
