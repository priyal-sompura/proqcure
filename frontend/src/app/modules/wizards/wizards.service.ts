import { Injectable } from '@angular/core';
import { Observable, of, Subject } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
import { environment } from 'src/environments/environment';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root'
})
export class WizardsService extends QpmsBaseService {
    public orgSubject = new Subject<void>();
    org$ = this.orgSubject.asObservable();
    triggerEventOrg() {
        this.orgSubject.next();
    }

    createDepartments(body: any): Observable<any> {
        return this.post(`organizations/departments/`, body);
    }

    retrieveDepartments(id: any): Observable<any> {
        return this.get(`organizations/departments/${id}/`);
    }

    updateDepartments(id: any, body: any): Observable<any> {
        return this.put(`organizations/departments/${id}/`, body);
    }

    deleteDepartments(id: any): Observable<any> {
        return this.delete(`organizations/departments/${id}/`);
    }
}