import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';

@Injectable({
    providedIn: 'root'
})
export class ProductService extends QpmsBaseService {
    createProduct(body: any): Observable<any> {
        return this.post(`products/?organization_id=${this.org()}`, body);
    }

    getProductRetrieve(id: any): Observable<any> {
        return this.get(`products/${id}/?organization_id=${this.org()}`);
    }

    getProduct(searchText?: any, ordering?: any,custom?:any): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (searchText) {
            params += `&search=${searchText}`;
        }
        if (ordering) {
            params += `&ordering=${ordering}`;
        }

        if (custom) {
            params += `&${custom}`;
        }
        return this.get(`products/${params}`);
    }

    getproducvariation(all_result?: boolean): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result !== undefined) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`product-specification/${params}`)
    }

    updateProduct(body: any, id: any): Observable<any> {
        return this.put(`products/${id}/?organization_id=${this.org()}`, body);
    }

    deleteProduct(id: any): Observable<any> {
        return this.delete(`products/${id}/?organization_id=${this.org()}`);
    }

    getproducttexclass(all_result?: boolean): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result !== undefined) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`product-taxclass/${params}`)
    }

    // Product-Addons
    getProductAddons(all_result?: boolean): Observable<any> {
        let params = `?organization_id=${this.org()}`;
        if (all_result !== undefined) {
            params += `&all_result=${all_result}`;
        }
        return this.get(`addon-products/${params}`)
    }

    createProductAddons(body: any): Observable<any> {
        return this.post(`product-addon/?organization_id=${this.org()}`, body);
    }

    createProductAddonsPayment(body: any): Observable<any> {
        return this.post(`product-addon/payment/?organization_id=${this.org()}`, body);
    }

    convertToValueLabelArray(inputArray: any[], idKey: string, nameKey: string): any[] {
        if (nameKey.includes(',')) {
            return inputArray.map(item => {
                let label = '';
                const keys = nameKey.split(',');
                for (var key in keys) {
                    label += `${item[keys[key]]} `
                }
                return {
                    value: item[idKey],
                    label: label
                }
            });
        } else {
            return inputArray.map(item => ({
                value: item[idKey],
                label: item[nameKey]
            }));
        }
    }
}