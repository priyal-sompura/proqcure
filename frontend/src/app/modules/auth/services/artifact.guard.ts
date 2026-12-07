import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';

@Injectable({
  providedIn: 'root',
})
export class ArtifactGuard {
  jsonData:any = [];
  constructor(private router: Router,private routingUtil:RoutingUtil) { }

  canActivate(route: ActivatedRouteSnapshot): boolean {
    let module: any = localStorage.getItem('artiFacts');
    this.jsonData = JSON.parse(module);
    const hasRole = this.routingUtil.findBySlug(this.jsonData,route.data['childern'],route.data['parent'])
    if (hasRole) {
      return true;
    } else {
      this.router.navigate(['/error/404']);
      return false;
    }
  }
}
