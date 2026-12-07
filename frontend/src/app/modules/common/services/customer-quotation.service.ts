import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root'
})
export class CustomerQuotationService extends QpmsBaseService {


  getCustomerquotation(searchText?: any, all_result?: Boolean, projectId?: any, mrId?: any, supplierId?: any): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (searchText) {
      params += `&search=${searchText}`;
    }
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    if (projectId) {
      params += `&project_id=${projectId}`;
    }
    if (mrId) {
      params += `&inquiry_id=${mrId}`;
    }
    if (supplierId) {
      params += `&supplier_id=${supplierId}`;
    }
    return this.get(`customer/quotation/${params}`);
  }

  getMaterialrequisition(boqId?: any, searchText?: string, ordering?: any, all_result?: boolean, projectId?: any,): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (boqId) {
      params += `&boq_id=${boqId}`;
    }
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    if (ordering) {
      params += `&ordering=${ordering}`;
    }
    if (searchText) {
      params += `&search=${searchText}`;
    }
    if (projectId) {
      params += `&project_id=${projectId}`;
    }
    return this.get(`material-requisition/${params}`);
  }

  getProjectlist(): Observable<any> {
    return this.get(`projects/?organization_id=${this.org()}&all_result=true`);
  }

  getSupplierPo(projectId?: any, mrId?: any, supplierId?: any): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (projectId) {
      params += `&project_id=${projectId}`
    }
    if (mrId) {
      params += `&mr_id=${mrId}`;
    }
    if (supplierId) {
      params += `&supplier_id=${supplierId}`;
    }
    return this.get(`inquiry/supplier/${params}`);
  }

  getCustomerquotationretrive(id: any, all_result?: boolean, searchText?: any) {
    let params = `?organization_id=${this.org()}`;
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    if (searchText) {
      params += `&search=${searchText}`;
    }
    return this.get(`quotation-item/${params}&quotation_id=${id}`);
  }

  getInquiry(all_result?: Boolean, mrId?: any, project_id?: any): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    if (mrId) {
      params += `&inquiry_id=${mrId}`;
    }
    if (project_id) {
      params += `&project_id=${project_id}`;
    }
    return this.get(`inquiry/${params}`);
  }
}
