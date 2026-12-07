import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class SetUpService extends QpmsBaseService {
    getMemberPaySlipData: any;

    // Departments
    createDepartments(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        body.organization = ID;
        return this.post(`organizations/departments/`, body);
    }

    getDepartments(searchText?: string, ordering?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`organizations/departments/${params}`);
    }

    updateDepartments(body: any, id: any): Observable<any> {
        return this.put(`organizations/departments/${id}/?organization_id=${this.org()}`, body);
    }

    deleteDepartments(id: Number): Observable<any> {
        return this.delete(`organizations/departments/${id}/?organization_id=${this.org()}`,);
    }

    //Designations
    createDesignations(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        body.organization = ID;
        return this.post(`organizations/designations/`, body);
    }

    getDesignations(searchText?: string, ordering?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`organizations/designations/${params}`);
    }

    updateDesignations(body: any, id: any): Observable<any> {
        return this.put(`organizations/designations/${id}/?organization_id=${this.org()}`, body);
    }

    deleteDesignations(id: Number): Observable<any> {
        return this.delete(`organizations/designations/${id}/?organization_id=${this.org()}`,);
    }


    // Member-Types
    createmembertype(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        body.organization = ID;
        return this.post(`organizations/member-types/`, body);
    }

    getMemberType(searchText?: string, ordering?: any, all_result?: boolean): Observable<any> {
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
        return this.get(`organizations/member-types/${params}`);
    }

    updatemembertype(body: any, id: any): Observable<any> {
        return this.put(`organizations/member-types/${id}/?organization_id=${this.org()}`, body,);
    }

    deleteMemberType(id: Number): Observable<any> {
        return this.delete(`organizations/member-types/${id}/?organization_id=${this.org()}`,);
    }


    // Work-Address
    createworkaddress(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        return this.post(`organizations/work-address/?organization_id=${ID}`, body,);
    }

    getWorkAddress(searchText?: string, ordering?: any, all_result?: boolean): Observable<any> {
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
        return this.get(`organizations/work-address/${params}`);
    }

    updateworkaddress(body: any, id: any): Observable<any> {
        return this.put(`organizations/work-address/${id}/?organization_id=${this.org()}`, body,);
    }

    deleteworkaddress(id: Number): Observable<any> {
        return this.delete(`organizations/work-address/${id}/?organization_id=${this.org()}`);
    }

    // Tax-Class
    gettaxclass(searchText?: string, ordering?: any, all_result?: boolean): Observable<any> {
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
        return this.get(`tax-class/${params}`);
    }

    createtaxclass(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        return this.post(`tax-class/?organization_id=${ID}`, body,);
    }

    deletetaxclass(id: Number): Observable<any> {
        return this.delete(`tax-class/${id}/?organization_id=${this.org()}`);
    }

    updatetaxclass(body: any, id: any): Observable<any> {
        return this.put(`tax-class/${id}/?organization_id=${this.org()}`, body,);
    }

    // Product-Attributes
    getProductSpecification(searchText?: string, ordering?: any, all_result?: boolean): Observable<any> {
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
        return this.get(`product-specification/${params}`);
    }

    createproductspecification(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        return this.post(`product-specification/?organization_id=${ID}`, body);
    }

    deleteProductSpecification(id: Number): Observable<any> {
        return this.delete(`product-specification/${id}/?organization_id=${this.org()}`);
    }

    updateproductspecification(body: any, id: any): Observable<any> {
        return this.put(`product-specification/${id}/?organization_id=${this.org()}`, body);
    }


    //currency

    createcurrency(body: any, id?: any): Observable<any> {
        const ID: any = this.org() ? this.org() : id;
        body.organization = ID;
        return this.post(`organizations/currency/conversion/`, body);
    }

    getcurrency(searchText?: string, ordering?: any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }
        return this.get(`organizations/currency/conversion/${params}`);
    }

    updatecurrency(body: any, id: any): Observable<any> {
        return this.put(`organizations/currency/conversion/${id}/?organization_id=${this.org()}`, body);
    }

    deletecurrency(id: Number): Observable<any> {
        return this.delete(`organizations/currency/conversion/${id}/?organization_id=${this.org()}`,);
    }

    //uom
    createUom(body: any): Observable<any> {
        return this.post(`organizations/uom/conversion/?organization_id=${this.org()}`, body);
    }
}
