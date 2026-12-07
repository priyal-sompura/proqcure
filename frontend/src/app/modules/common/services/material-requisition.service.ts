import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';

@Injectable({
    providedIn: 'root',
})
export class MaterialRequisitionService extends QpmsBaseService {

    createMaterialrequisition(body: any): Observable<any> {
        return this.post(`material-requisition/?organization_id=${this.org()}`, body);
    }

    getMaterialrequisition(boqId?: any,searchText?: string, ordering?: any, all_result?: boolean, projectId?: any,): Observable<any> {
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

    getMRItem(searchText?: string, ordering?: any, all_result?: boolean, projectId?: any, boqId?: any, mrId?: any): Observable<any> {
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
            params += `&material_requisition_id=${mrId}`;
        }
        return this.get(`material-requisition-items/${params}`);
    }

    getBoq(projectId?: any, ordering?: any, all_result?: boolean): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (projectId) {
            params += `&project_id=${projectId}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`boq/${params}`);
    }

    retrieveMrItem(mrItemId: any): Observable<any> {
        return this.get(`material-requisition-items/${mrItemId}/?organization_id=${this.org()}`);
    }

    getMRItemById(mrId: any,projectId?:any,boqId?:any): Observable<any> {
        return this.get(`material-requisition-items/?material_requisition_id=${mrId}&organization_id=${this.org()}`);
    }

    getBoqlist(projectId: any): Observable<any> {
        return this.get(`boq/?project_id=${projectId}&organization_id=${this.org()}`);
    }

    getBoqItemList(boqId: any,type?:any): Observable<any> {
        let params = `?organization_id=${this.org()}&boq_id=${boqId}`;
        if (type) {
            params += `&active=${type}`;
        }
        return this.get(`boq-items/${params}`);
    }

    updateMaterialrequisition(body: any, id: any): Observable<any> {
        return this.put(`material-requisition/${id}/?organization_id=${this.org()}`, body);
    }

    updateSpecification(body: any, mrItemId: any): Observable<any> {
        return this.patch(`material-requisition-items/${mrItemId}/?organization_id=${this.org()}`, body);
    }

    getProjectlist(): Observable<any> {
        return this.get(`projects/?organization_id=${this.org()}&all_result=true`);
    }

}