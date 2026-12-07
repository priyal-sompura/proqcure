import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';

@Injectable({
    providedIn: 'root'
})
export class CategoriesService extends QpmsBaseService {
    getCategories(searchText?: string, ordering?: any, all_result?: boolean, status?: any,custom?:any): Observable<any> {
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
        if (status) {
            params += `&status=${status}`;
        }
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`categories/${params}`);
    }
}