import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class ProjectService extends QpmsBaseService {
    createProjects(body: any): Observable<any> {
        return this.post(`projects/?organization_id=${this.org()}`, body);
    }

    getProjects(searchText?: any, all_result?: Boolean): Observable<any> {
        let params = `?organization_id=${this.org()}&child=true`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (all_result) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`projects/${params}`);
    }

    updateProjects(body: any, projectId: any): Observable<any> {
        return this.put(`projects/${projectId}/?organization_id=${this.org()}`, body);
    }
}