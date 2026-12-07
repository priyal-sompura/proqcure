import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class RoleService extends QpmsBaseService {
    orgId: any
    org() {
        return localStorage.getItem('Org_Id');
    }

    //Role
    getRoleList(all_result?: boolean,custom?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result !== undefined) {
            params += `&all_result=${all_result}`;
        }
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`organizations/role/${params}`);
    }

    createRole(body: any): Observable<any> {
        return this.post(`organizations/role/?organization_id=${this.org()}`, body);
    }

    updateRole(id: any, body: any): Observable<any> {
        return this.put(`organizations/role/${id}/?organization_id=${this.org()}`, body);
    }

    getRoleRetrieve(id: any,custom?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`organizations/role/${id}/${params}`);
    }

    deleteRole(id: any): Observable<any> {
        return this.delete(`organizations/role/${id}/?organization_id=${this.org()}`);
    }

    getRolebySearch(searchText: string): Observable<any> {
        return this.get(`organizations/role/?organization_id=${this.org()}&search=${searchText}`);
    }

    // Artifacts
    getArtifacts(product_id?:any): Observable<any> {
        return this.get(`artifacts/?product_id=${product_id}`);
    }

    // roleArtifactsMapping
    createUpdateRoleArtifactsMapping(body: any): Observable<any> {
        return this.post(`role-artifact-mapping/?organization_id=${this.org()}`, body);
    }
}
