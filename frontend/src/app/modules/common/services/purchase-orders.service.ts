import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class PurchaseOrdersService extends QpmsBaseService {
    
    createPurchaseOrders(body: any): Observable<any> {
        return this.post(`purchase-order/?organization_id=${this.org()}`, body);
    }

    getPurchaseOrders(searchText?: any, ordering?: any, all_result?: Boolean, projectId?: any, inqId?: any, supplierId?: any): Observable<any> {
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
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        if (supplierId) {
            params += `&supplier_id=${supplierId}`;
        }
        return this.get(`purchase-order/${params}`);
    }

    getMaterialrequisition(mrId?: any,searchText?: string, ordering?: any, all_result?: boolean, projectId?: any,): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (mrId) {
            params += `&mr_id=${mrId}`;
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

    getSupplierPo( projectId?: any, mrId?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (projectId) {
            params += `&project_id=${projectId}`;
        }
        if (mrId) {
            params += `&mr_id=${mrId}`;
        }
        return this.get(`inquiry/supplier/${params}`);
      }

    getPOItem(searchText?: string, ordering?: any, all_result?: boolean): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        return this.get(`purchase-order/${params}`);
    }

    deletePurchaseOrders(id: any): Observable<any> {
        return this.delete(`purchase-order/${id}/?organization_id=${this.org()}`);
    }

    retrivePurchaseOrdersItems(poId:any,all_result?:any,searchText?:any){
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        return this.get(`purchase-order-item/${params}&purchase_order=${poId}`);
    } 

    getPurchaseOrdersbyProject(projectId: any): Observable<any> {
        let params = `?project_id=${projectId}&organization_id=${this.org()}`;
        return this.get(`purchase-order/${params}`);
    }

    getInquiryList(projectId: any): Observable<any> {
        return this.get(`inquiry/?project_id=${projectId}&organization_id=${this.org()}`);
    }

    getInquiryItemsList(inquiryId: any): Observable<any> {
        return this.get(`inquiry/${inquiryId}/?organization_id=${this.org()}`);
    }

    getSupplierList(): Observable<any> {
        return this.get(`company/?type=2&all_result=true`)
    }

    getProjectlist(): Observable<any> {
        return this.get(`projects/?organization_id=${this.org()}`);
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

    getSupplier(searchText?: any, ordering?: any, all_result?: Boolean, projectId?: any, POId?: any, supplierId?: any): Observable<any> {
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
          return this.get(`purchase-order/supplier/${params}`);
    }
}