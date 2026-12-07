import { EventEmitter, Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
import { environment } from '../../../../environments/environment';

const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root',
})
export class OrganizationService extends QpmsBaseService {
  public orgSubject = new Subject<void>();
  private artifacts: any;
  private date: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  org$ = this.orgSubject.asObservable();
  private userAccess: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  private userArtifacts: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  private userType: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  private workAddress: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  private activeType: BehaviorSubject<any> = new BehaviorSubject<any>(null);
  errorEvent: EventEmitter<any> = new EventEmitter<any>();
  private searchTextSubject = new BehaviorSubject<string>('');

  emitError(error: any) {
    this.errorEvent.emit(error);
  }
  setType(type: any) {
    this.userType.next(type);
  }

  getType(): Observable<any> {
    return this.userType.asObservable();
  }

  setOrgWorkAddress(type: any) {
    this.workAddress.next(type);
  }

  getOrgWorkAddress(): Observable<any> {
    return this.workAddress.asObservable();
  }

  setActive(type: any) {
    this.activeType.next(type)
  }
  getActive(): Observable<any> {
    return this.activeType.asObservable();
  }
  scrollToError(form: any) {
    if (form.invalid) {
      let firstInvalidControl = document.getElementsByClassName('fv-plugins-message-container')[0];
      if (firstInvalidControl) {
        const elem: any = firstInvalidControl.parentElement;
        elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        (elem as HTMLElement).focus();
      }
    }
  }

  triggerEventOrg() {
    this.orgSubject.next();
  }
  setArtifactsValue(data: any): void {
    this.artifacts = data;
  }

  getArtifactsValue(): any {
    return this.artifacts;
  }

  setSearchText(searchText: string): void {
    this.searchTextSubject.next(searchText);
  }
  getSearchText(): Observable<string> {
    return this.searchTextSubject.asObservable();
  }

  setDateValue(data: any): void {
    this.date.next(data);
  }

  getDateValue(): Observable<any> {
    return this.date.asObservable();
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
      return inputArray ? inputArray.map(item => ({
        value: item[idKey],
        label: item[nameKey]
      })) : [];
    }
  }

  convertToCountryList(inputArray: any[], idKey: string, searchTerm?: any): any[] {
    if (!inputArray || inputArray.length === 0) return [];
    const filteredArray = searchTerm
      ? inputArray.filter(item => item[idKey].toLowerCase().includes(searchTerm.toLowerCase()))
      : inputArray;
    return filteredArray.filter(item => item[idKey] && item[idKey]).map(item => {
      return {
        value: parseInt(item[idKey]),
        label: `+${item[idKey]}`
      };
    });
  }

  setUserAccess(data: any): void {
    this.userAccess.next(data);
  }

  getUserAccess(): Observable<any> {
    return this.userAccess.asObservable();
  }

  getUserArtifacts(): Observable<any> {
    return this.userArtifacts.asObservable();
  }

  setUserArtifacts(data: any): void {
    this.userArtifacts.next(data);
  }

  getArtifacts(): Observable<any> {
    return this.get(`artifacts/`)
  }

  getOrganizations(all_result?: boolean): Observable<any> {
    let params = ``;
    if (all_result) {
      params += `?all_result=${all_result}`;
    }
    return this.get(`organizations/${params}`);
  }

  getCountries(all_result?: boolean): Observable<any> {
    let params = ``;
    if (all_result) {
      params += `?all_result=${all_result}`;
    }
    return this.get(`country/${params}`);
  }

  getIndustries(abc?: any, xyz?: string, all_result?: boolean): Observable<any> {
    let params = ``;
    if (all_result) {
      params += `?&all_result=${all_result}`;
    }
    return this.get(`industries/${params}`);
  }

  createOrganizations(body: any): Observable<any> {
    return this.post(`company/`, body);
  }

  OrganizationValidation(body: any): Observable<any> {
    return this.post(`company/validate_data/`, body);
  }

  retrieveOrganizations(id: any): Observable<any> {
    return this.get(`company/${id}/?organization_id=${this.org()}`);
  }

  getCompanyList() {
    return this.get('company/');
  }

  updateOrganizations(id: any, body: any, org?: any): Observable<any> {
    let params = org ? `?organization_id=${this.org()}` : '';
    return this.put(`company/${id}/${params}`, body);
  }

  deleteOrganizations(id: any): Observable<any> {
    return this.delete(`company/${id}/`);
  }

  businessStructure(all_result?: boolean): Observable<any> {
    let params = ``;
    if (all_result) {
      params += `?&all_result=${all_result}`;
    }
    return this.get(`business-structure/${params}`);
  }

  getCurrencies(all_result?: boolean): Observable<any> {
    let params = ``;
    if (all_result) {
      params += `?&all_result=${all_result}`;
    }
    return this.get(`currencies/${params}`);
  }

  getPagination(url: any, filterField?: any): Observable<any> {
    let params = ''
    if (filterField) {
      params += `&${filterField}`;
    }
    const newUrl = url?.replace(`http://`, `http://`)
    return this.getCustomUrl(`${newUrl}${params}`);
  }

  getDepartments(all_result?: boolean): Observable<any> {
    const organizationId = localStorage.getItem('Org_Id');
    let params = `?organization_id=${organizationId}`;
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    return this.get(`organizations/departments/${params}`);
  }

  getDesignations(all_result?: boolean): Observable<any> {
    const organizationId = localStorage.getItem('Org_Id');
    let params = `?organization_id=${organizationId}`;
    if (all_result !== undefined) {
      params += `&all_result=${all_result}`;
    }
    return this.get(`organizations/designations/${params}`);
  }

  getWorkAddress(all_result?: boolean): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    return this.get(`organizations/work-address/${params}`);
  }

  // members
  getMembers(filterField?: string, ordering?: any, all_result?: Boolean): Observable<any> {
    let params = `?organization_id=${this.org()}`;
    if (filterField) {
      params += `&${filterField}`;
    }
    if (ordering) {
      params += `&ordering=${ordering}`;
    }
    if (all_result) {
      params += `&all_result=${all_result}`;
    }
    return this.get(`organizations/members/${params}`);
  }

  updateMember(body: any, id: Number): Observable<any> {
    return this.put(`organizations/members/${id}/?organization_id=${this.org()}`, body);
  }

  deleteMember(id: Number): Observable<any> {
    return this.delete(`organizations/members/${id}/?organization_id=${this.org()}`);
  }

  retrieveMember(id: number): Observable<any> {
    return this.get(`organizations/members/${id}/?organization_id=${this.org()}`)
  }

  createMember(body: any, id?: any): Observable<any> {
    const ID: any = this.org() ? this.org() : id;
    return this.post(`organizations/members/?organization_id=${ID}`, body);
  }

  //userProfile
  getProfile(): Observable<any> {
    return this.get(`user-profile/?organization_id=${this.org()}`);
  }

  getProfileSalary(): Observable<any> {
    return this.get(`profile-salary/?organization_id=${this.org()}`);
  }

  getProfilesalarylogs(): Observable<any> {
    return this.get(`member-salary-logs/profile/?organization_id=${this.org()}`);
  }

  resetPassword(body: any): Observable<any> {
    return this.post(`password-change/`, body);
  }

  //Notification
  registerDevice(body: any): Observable<any> {
    return this.post(`fcm/register/device/`, body);
  }

  createCompanyDocuments(body: any) {
    return this.post('company/documents/', body);
  }


  //Document

  deleteDocument(id: Number): Observable<any> {
    return this.delete(`company/documents/${id}/?organization_id=${this.org()}`);
  }

  getdocument(id: number): Observable<any> {
    return this.get(`company/documents/?organization_id=${this.org()}`)
  }

  documentUpload(body: any, id?: any): Observable<any> {
    const ID: any = this.org() ? this.org() : id;
    return this.post(`company/documents/?organization_id=${this.org()}`, body);
  }

  totalTax(TaxClasses: any, qty: any, unit_price: any, item?: any) {
    let totalExpenses = 0;
    let adjustedUnitPrice = unit_price;
    if (item?.discount_type == 2) {
      const discount = (unit_price * item?.discount_value) / 100;
      adjustedUnitPrice -= discount;
    } else if (item?.discount_type == 3) {
      adjustedUnitPrice -= item?.discount_value;
    }
    adjustedUnitPrice = Math.max(adjustedUnitPrice, 0);
    if (TaxClasses) {
      TaxClasses.forEach((taxClass: any) => {
        if (taxClass.tax_class_type === 1) {
          totalExpenses += (parseFloat(adjustedUnitPrice) * parseInt(taxClass.value) / 100);
        } else {
          totalExpenses += parseInt(taxClass.value);
        }
      });
    }
    return totalExpenses * qty;
  }
}
