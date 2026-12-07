import { Injectable } from '@angular/core';
import Swal, { SweetAlertOptions } from 'sweetalert2'

@Injectable({
  providedIn: 'root',
})
export class AlertService {

  constructor() {}

  showAlert(options: SweetAlertOptions): Promise<any> {
    const data = {
      ...options,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
    }
    return Swal.fire(data);
  }
}
