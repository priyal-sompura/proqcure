import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment.dev';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
import { Observable, catchError, throwError } from 'rxjs';
const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root'
})
export class AddSupplierService  extends QpmsBaseService{
    createSupplier(body: any): Observable<any> {
        return this.post(`supplier-onboarding/?organization_id=${this.org()}`, body).pipe(
            catchError(error=>{
                console.log('error' , error );
                return throwError(error);
            })
        );
    }
    getSupplier(searchText?: any,ordering?: any, all_result?: Boolean): Observable<any> {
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
        return this.get(`supplier-onboarding/${params}`);
    }
    updateSupplier(body: any, supplierId: any): Observable<any> {
        return this.put(`supplier-onboarding/${supplierId}/?organization_id=${this.org()}`, body);
    }
    retrieveSupplier(id:any){
        return this.get(`supplier-onboarding/${id}/?organization_id=${this.org()}`);
    }
}
