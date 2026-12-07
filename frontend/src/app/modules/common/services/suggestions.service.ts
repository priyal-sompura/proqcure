import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { QpmsBaseService } from 'src/app/proqcure/kt/_utils/base.service';


const API_USERS_URL = `${environment.apiUrl}`;

@Injectable({
    providedIn: 'root',
})
export class SuggestionsService extends QpmsBaseService {

    createSuggestions(body: any): Observable<any> {
        return this.post(`suggestions/?organization_id=${this.org()}`, body);
    }

    listSuggestions(): Observable<any> {
        return this.get(`suggestions/?organization_id=${this.org()}`);
    }
}