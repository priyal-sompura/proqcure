import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class InquiryService extends QpmsBaseService {

    private payloadSource = new BehaviorSubject<any>(null);
    currentPayload = this.payloadSource.asObservable();

    changePayload(payload: any) {
        this.payloadSource.next(payload);
    }

    createInquiry(body: any): Observable<any> {
        return this.post(`inquiry/?organization_id=${this.org()}`, body);
    }



    getInquiry(searchText?: any, ordering?: any, all_result?: Boolean, boqId?: any, mrId?: any, project_id?: any): Observable<any> {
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
        if (boqId) {
            params += `&boq_id=${boqId}`;
        }
        if (mrId) {
            params += `&mr_id=${mrId}`;
        }
        if (project_id) {
            params += `&project_id=${project_id}`;
        }
        return this.get(`inquiry/${params}`);
    }

    //

    getBoq(projectId?: any, ordering?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (projectId) {
            params += `&project_id=${projectId}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`boq/${params}`);
    }

    getINQItem(searchText?: string, ordering?: any, all_result?: boolean, projectId?: any, boqId?: any, mrId?: any, custom?: any): Observable<any> {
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
        if (projectId) {
            params += `&project_id=${projectId}`;
        }
        if (boqId) {
            params += `&boq_id=${boqId}`;
        }
        if (mrId) {
            params += `&mr_id=${mrId}`;
        }
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`inquiry-item/${params}`);
    }

    retriveInquiry(inqId: any,custom?:any) {
        let params = `?organization_id=${this.org()}`;
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`inquiry-item/${inqId}/${params}`);
    }

    getInquirybyProject(projectId: any): Observable<any> {
        let params = `?project_id=${projectId}&organization_id=${this.org()}`;
        return this.get(`inquiry/${params}`);
    }

    getInquiryById(inqId: any, ordering?: any, use_type?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (use_type) {
            params += `&use_type=${use_type}`;
        }
        return this.get(`inquiry/${inqId}/${params}`);
    }

    // supplier
    getsupplierInquiryById(inqId: any, ordering?: any,all_result?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`inquiry/suppliers/${params}`);
    }

    // price comparision

    getPriceCompar(inqId?: any,all_result?:any) {

        let params = `?organization_id=${this.org()}`;
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`inquiry/price/comparison/${params}`);
    }

    updateInquiry(body: any, projectId: any): Observable<any> {
        return this.put(`inquiry/${projectId}/?organization_id=${this.org()}`, body);
    }

    getMaterialRequisitionList(projectId: any): Observable<any> {
        return this.get(`material-requisition/?project_id=${projectId}&organization_id=${this.org()}`);
    }

    
    getMaterialRequisitionItemsList(materialrequisitionId?: any , searchText?: any ): Observable<any> {
        let params = `?organization_id=${this.org()}`;
    
        if (materialrequisitionId) {
            params += `&material_requisition_id=${materialrequisitionId}`;
        }

        if (searchText) {
            params += `&search=${searchText}`;
        }
        
        return this.get(`material-requisition-items/${params}`);
            //     // return this.get(`material-requisition-items/?material_requisition_id=${materialrequisitionId} &organization_id=${this.org()}`);

    }
    
    getSupplierList(all_result?: any, type?: any, use_type?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (type) {
            params += `&type=${type}`;
        }
        if (use_type) {
            params += `&use_type=${use_type}`;
        }
        return this.get(`company/${params}`)
    }

    getProjectlist(): Observable<any> {
        return this.get(`projects/?organization_id=${this.org()}&all_result=true&use_type=boq`);
    }

    getCustomerlist(all_result?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`inquiry/customers/${params}`);
    }

    createQuotation(body: any): Observable<any> {
        return this.post(`quotation/?organization_id=${this.org()}`, body)
    }

    getCurrencyConversions(inqId: any, ordering?: any,all_result?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`inquiry/price/comparison/currency/conversions/${params}`);
    }

    getQuotationAnalyser(inqId: any, ordering?: any,all_result?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`supplier/quotation-analyser/${params}`);
    }

    updateCurrencyConversions(body: any,inqId?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (inqId) {
            params += `&inquiry_id=${inqId}`;
        }
        return this.post(`inquiry/price/comparison/currency/conversions/update/${params}`, body);
    }

    // inquiry for supplier
    getSupplierInquiry(all_result?: any,mrID?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (mrID) {
            params += `&mr_id=${mrID}`;
        }
        return this.get(`inquiry/supplier/${params}`);
    }

    //Quotation
    getSupplierQuotation(all_result?: any, inquiry_id?: any,searchText?: any,custom?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (inquiry_id) {
            params += `&inquiry_id=${inquiry_id}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`quotation/${params}`);
    }

    getQuotationById(inqId: any, ordering?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`quotation/${inqId}/${params}`);
    }

    //

    getInquiryforSupplier(all_result?: any, use_type?: any, searchText?: any, ordering?: any, customer_id?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (use_type) {
            params += `&use_type=${use_type}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (customer_id) {
            params += `&customer_id=${customer_id}`
        }
        return this.get(`inquiry/${params}`);
    }

    getInquiryItem(all_result?: any, use_type?: any, searchText?: any, ordering?: any, inquiry_id?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (use_type) {
            params += `&use_type=${use_type}`;
        }
        if (ordering) {
            params += `&use_type=${ordering}`;
        }
        if (inquiry_id) {
            params += `&inquiry_id=${inquiry_id}`
        }
        return this.get(`inquiry-item/${params}`);
    }

    //po


    createInquiryCutomerPo(body: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        return this.post(`inquiry/purchase-order/${params}`, body);
    }

    createCutomerPo(body: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        return this.post(`purchase-order/${params}`, body);
    }

    
    updateCutomerPo(body: any, id: any): Observable<any> {
        return this.put(`purchase-order/${id}/?organization_id=${this.org()}`, body);
    }
    retriveCutomerPo(Id: any) {
        return this.get(`purchase-order/${Id}/?organization_id=${this.org()}`);
    }

    getSupplierPo(all_result?: any, use_type?: any, searchText?: any, ordering?: any, inquiry_id?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (inquiry_id) {
            params += `&inquiry_id=${inquiry_id}`
        }
        return this.get(`supplier/purchase-order/${params}`);
    }

    PoStatusUpdate(body: any, id: any) {
        return this.patch(`supplier/purchase-order/${id}/?organization_id=${this.org()}`, body);
    }
}