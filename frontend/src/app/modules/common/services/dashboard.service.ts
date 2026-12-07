import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';
const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
  providedIn: 'root'
})
export class DashboardService extends QpmsBaseService  {
  
  getProjectlist( dashboardList?:boolean , child?:boolean , projectId?:any , startDate?:any , endDate?:any, all_result?: any): Observable<any> {

    let params = `?organization_id=${this.org()}`;
    if (dashboardList) {
        params += `&dashboard_list=${dashboardList}`;
    }
    if (child) {
        params += `&child=${child}`;
    }
    if (projectId) {
      params += `&project_id=${projectId}`;
    }
    if(startDate){
      params += `&start_date=${startDate}`;
    }
    if(endDate){
      params += `&end_date=${endDate}`;
    }
    if(all_result){
      params += `&all_result=${all_result}`;
    }
    return this.get(`projects/${params}`);    
  }
  
getCategories( dashboardList?:boolean,all_result?: boolean,startDate?:any , endDate?:any): Observable<any> {
  let params = `?organization_id=${this.org()}`;
 
  if (dashboardList) {
    params += `&dashboard_list=${dashboardList}`;
}

  if (all_result) {
      params += `&all_result=${all_result}`;
  }
  if(startDate){
    params += `&start_date=${startDate}`;
  }
  if(endDate){
    params += `&end_date=${endDate}`;
  }
  return this.get(`categories/${params}`);
}

getProjectSummary(projectId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if (projectId) {
    params += `&project_id=${projectId}`;
  }
  if (startDate) {
    params += `&start_date=${startDate}`;
  }
  if (endDate) {
    params += `&end_date=${endDate}`;
  }
  
  return this.get(`customer/dashboard/project-summary/${params}`);
}
  


getMaterialrequisition(projectId: any , supplierId?:any , startDate?:any , endDate?:any): Observable<any> {
  let params = `?organization_id=${this.org()}`;
  if (projectId) {
      params += `&project_id=${projectId}`;
  }
  if (supplierId) {
    params += `&supplier_id=${supplierId}`;
  }

  if(startDate){
  params += `&start_date=${startDate}`;
  }
  if(endDate){
  params += `&end_date=${endDate}`;
  }
  return this.get(`material-requisition/${params}`);
}




getBoq(projectId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;

  if (projectId) {
    params += `&project_id=${projectId}`;
  }
  
  if(startDate){
    params += `&start_date=${startDate}`;
  }
    if(endDate){
    params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/boq/${params}`);
}

getMr(projectId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;

  if (projectId) {
    params += `&project_id=${projectId}`;
  }
  if(startDate){
  params += `&start_date=${startDate}`;
  }
  if(endDate){
  params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/mr/${params}`);
}

getInquiry(projectId?: any  , MrId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if (projectId) {
    params += `&project_id=${projectId}`;
}
if (MrId) {
  params += `&mr_id=${MrId}`;
}

if(startDate){
  params += `&start_date=${startDate}`;
  }
  if(endDate){
  params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/inquiry/${params}`);
}

getPO(projectId?: any , supplierId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;

  if (projectId) {
    params += `&project_id=${projectId}`;
}
if (supplierId) {
  params += `&supplier_id=${supplierId}`;
} 

if(startDate){
  params += `&start_date=${startDate}`;
  }
  if(endDate){
  params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/purchase-order/${params}`);
}


getSupplierPo( projectId?: any , startDate?:any , endDate?:any): Observable<any> {
  let params = `?organization_id=${this.org()}`;
  if (projectId) {
      params += `&project_id=${projectId}`
  }
  if(startDate){
    params += `&start_date=${startDate}`;
    }
    if(endDate){
    params += `&end_date=${endDate}`;
    }

  return this.get(`inquiry/supplier/${params}`);
}

getDeliveryorder(projectId?: any ,supplierId?:any, MrId?:any , startDate?:any , endDate?:any) {
  let params = `?organization_id=${this.org()}`;
  
  if (projectId) {
      params += `&project_id=${projectId}`;
  }
  if (MrId) {
    params += `&mr_id=${MrId}`;
  }
  if(supplierId){
    params += `&supplier_id=${supplierId}`;
  }
if(startDate){
  params += `&start_date=${startDate}`;
  }
  if(endDate){
  params += `&end_date=${endDate}`;
  }

  return this.get(`customer/dashboard/delivery-order/${params}`);
}

getInvoice(projectId?:any , supplierId?:any, MrId?: any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;

  if(projectId){
    params += `&project_id=${projectId}`;
  }
  if(supplierId){
    params += `&supplier_id=${supplierId}`;
  }
  if(MrId){
    params += `&mr_id=${MrId}`;
  }
  if(startDate){
    params += `&start_date=${startDate}`;
    }
    if(endDate){
    params += `&end_date=${endDate}`;
    }
  
  return this.get(`customer/dashboard/invoice/${params}`);
}



getProjectStatus(projectId?:any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if(projectId){
    params += `&project_id=${projectId}`;
  }
  if(startDate){
    params += `&start_date=${startDate}`;
    }
    if(endDate){
    params += `&end_date=${endDate}`;
    }
  return this.get(`customer/dashboard/project-status/${params}`);
}


 
  getSpedcategories(categoryId?:any, startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if(categoryId){
    params += `&category_id=${categoryId}`;
  }
  if(startDate){
    params += `&start_date=${startDate}`;
  }
  if(endDate){
    params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/category-spend/${params}`);
}

 
getSpedSuppliercategories(startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if(startDate){
    params += `&start_date=${startDate}`;
  }
  if(endDate){
    params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/category-spend-supplier/${params}`);
}


getProjectCost(projectId?:any , startDate?:any , endDate?:any){
  let params = `?organization_id=${this.org()}`;
  if(projectId){
    params += `&project_id=${projectId}`;
  }

  if(startDate){
    params += `&start_date=${startDate}`;
  }
  if(endDate){
    params += `&end_date=${endDate}`;
  }
  return this.get(`customer/dashboard/project-cost/${params}`);

}


}




