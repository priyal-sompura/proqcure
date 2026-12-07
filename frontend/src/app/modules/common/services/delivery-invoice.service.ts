import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment.dev';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
import { Observable } from 'rxjs';
const API_USERS_URL = `${environment.apiUrl}`;
@Injectable({
  providedIn: 'root'
})
export class DeliveryInvoiceService extends QpmsBaseService {
  getDeliveryInvoice(searchText?: any, all_result?: Boolean): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (searchText) {
      params += `&search=${searchText}`;
    }
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    return this.get(`delivery-order/${params}`);
  }
  getCDeliveryInvoice(searchText?: any, all_result?: Boolean, ordering?: any, projectId?: any, POId?: any, supplierId?: any): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (searchText) {
      params += `&search=${searchText}`;
    }
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    if (ordering) {
      params += `&ordering=${ordering}`;
    }
    if (projectId) {
      params += `&project_id=${projectId}`;
    }
    if (POId) {
      params += `&purchase_order_id=${POId}`;
    }
    if (supplierId) {
      params += `&supplier_id=${supplierId}`;
    }
    return this.get(`customer/delivery-order/${params}`);
  }

  deliveryInvoiceretrive(id: any, all_result?: any, searchText?: any) {
    let params = ``;
    if (searchText) {
      params += `&search=${searchText}`;
    }
    return this.get(`delivery-order-item/?organization_id=${this.org()}&all_result=${all_result}&delivery_id=${id}${params}`);
  }

  DoStatusUpdate(body: any, id: any) {
    return this.patch(`delivery-order-item/${id}/?organization_id=${this.org()}`, body);
  }

  invoiceStatusUpdate(body: any, id: any) {
    return this.put(`customer/invoice/${id}/?organization_id=${this.org()}`, body);
  }

  getProjectlist(): Observable<any> {
    return this.get(`projects/?organization_id=${this.org()}`);
  }

  getPurchaseOrders(searchText?: any, ordering?: any, all_result?: Boolean, projectId?: any, POId?: any, supplierId?: any): Observable<any> {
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
    if (projectId) {
        params += `&project_id=${projectId}`;
    }
    if (POId) {
        params += `&purchase_order_id=${POId}`;
    }
    if (supplierId) {
        params += `&supplier_id=${supplierId}`;
    }
    return this.get(`purchase-order/${params}`);
  }

  getSupplierPo(searchText?: any, ordering?: any, all_result?: Boolean, projectId?: any, POId?: any, supplierId?: any): Observable<any> {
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
    if (projectId) {
        params += `&project_id=${projectId}`;
    }
    if (POId) {
        params += `&purchase_order_id=${POId}`;
    }
    if (supplierId) {
        params += `&supplier_id=${supplierId}`;
    }
      return this.get(`delivery-order/supplier/${params}`);
  }

}
