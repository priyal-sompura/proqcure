import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
import { environment } from 'src/environments/environment.dev';
const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root'
})
export class PurchaseOrderListService extends QpmsBaseService {
  getPurchaseList(searchText?: any, ordering?: any, all_result?: Boolean): Observable<any> {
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
    return this.get(`purchase-order/${params}`);
}
}
