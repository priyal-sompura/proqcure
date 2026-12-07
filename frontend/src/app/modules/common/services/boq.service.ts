import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class BoqService extends QpmsBaseService {
    createBoq(body: any): Observable<any> {
        return this.post(`boq/?organization_id=${this.org()}`, body);
    }

    createSKU(body: any,inquiry_item_id?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (inquiry_item_id) {
            params += `&inquiry_item_id=${inquiry_item_id}`;
        }
        return this.post(`products/sku/${params}`, body);
    }

    getBoq(projectId?: any, ordering?: any ,searchText?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (projectId) {
            params += `&project_id=${projectId}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`boq/${params}`);
    }

    getBoqItemById(projectId?:any,boqId?: any): Observable<any> {
        let params = `?boq_id=${boqId}&organization_id=${this.org()}`;
        if(projectId){
            params += `&project_id=${projectId}`;
        }
        return this.get(`boq-items/${params}`);
    }

    getBoqItems(searchText?: any,projectId?:any, ordering?: any,all_result?: Boolean , boqId?: any): Observable<any> {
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
        if(projectId){
            params += `&project_id=${projectId}`;
        }
        if (boqId) {
            params += `&boq_id=${boqId}`;
        }
        return this.get(`boq-items/${params}`);
    }

    retrieveBoqItem(boqItemId: any): Observable<any> {
        return this.get(`boq-items/${boqItemId}/?organization_id=${this.org()}`);
    }

    updateBoqItem(boqItemId: any, body: any): Observable<any> {
        return this.put(`boq-items/${boqItemId}/?organization_id=${this.org()}`, body)
    }

    updateSpecification(boqItemId: any, body: any): Observable<any> {
        return this.patch(`boq-items/${boqItemId}/?organization_id=${this.org()}`, body)
    }

    deleteBoqItem(boqItemId: any): Observable<any> {
        return this.delete(`boq-items/${boqItemId}/?organization_id=${this.org()}`);
    }

    updateBoq(body: any, boqId: any): Observable<any> {
        return this.put(`boq/${boqId}/?organization_id=${this.org()}`, body);
    }

    getProjectlist(): Observable<any> {
        return this.get(`projects/?organization_id=${this.org()}&all_result=true&use_type=boq`);
    }


    getSKulist(all_result?:any,use_type?:any,type?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        if (use_type) {
            params += `&use_type=${use_type}`;
        }
        if (type) {
            params += `&type=${type}`;
        }
        return this.get(`product/sku/${params}`);
    }

    retriveProject(projectId: any): Observable<any> {
        return this.get(`projects/${projectId}/?organization_id=${this.org()}`)
    }
}