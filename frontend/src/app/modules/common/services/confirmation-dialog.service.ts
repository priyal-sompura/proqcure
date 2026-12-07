import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class ConfirmationService {
  private pathsRequiringConfirmation = [
    '/boq/add', '/inquiry/add', '/material-requisition/add'
  ];

  showConfirmationDialog(message: string): Promise<boolean> {
    return Swal.fire({
      title: 'Are you sure?',
      text: message,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    }).then((result) => {
      return result.isConfirmed;
    });
  }

  requiresConfirmation(path: string): boolean {
    return !this.pathsRequiringConfirmation.includes(path);
  }
}
