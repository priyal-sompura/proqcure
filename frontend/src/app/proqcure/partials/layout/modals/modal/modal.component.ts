import { Component, Input, TemplateRef, ViewChild } from '@angular/core';
import { ModalConfig } from '../modal.config';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss']
})
export class ModalComponent {
  @Input() public modalConfig: ModalConfig;
  @ViewChild('modal') private modalContent: TemplateRef<ModalComponent>;
  private modalRef: NgbModalRef;

  constructor(private modalService: NgbModal) { }

  open(): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      let dynamicClass = '';

      if (this.modalConfig.dynamicMaxWidth == '100vh') {
        dynamicClass += 'w-100vw';
      }

      if (this.modalConfig.dynamicMaxWidth == '60vh') {
        dynamicClass += 'w-60vw';
      }

      if (this.modalConfig.dynamicMaxWidth == '50vh') {
        dynamicClass += 'w-50vw';
      }

      if (this.modalConfig.dynamicMaxWidth == '40vh') {
        dynamicClass += 'w-40vw';
      }
      const modalOptions = {
        windowClass: dynamicClass
      };
      this.modalRef = this.modalService.open(this.modalContent, modalOptions);
      this.modalRef.result.then(resolve, resolve);
    });
  }

  async close(): Promise<void> {
    if (
      this.modalConfig.shouldClose === undefined ||
      (await this.modalConfig.shouldClose())
    ) {
      const result =
        this.modalConfig.onClose === undefined ||
        (await this.modalConfig.onClose());
      this.modalRef.close(result);
    }
  }

  async dismiss(): Promise<void> {
    if (this.modalConfig.disableDismissButton !== undefined) {
      return;
    }
    if (this.modalConfig.shouldDismiss === undefined || (await this.modalConfig.shouldDismiss())) {
      const result = this.modalConfig.onDismiss === undefined || (await this.modalConfig.onDismiss());
      if (!result) {
        return;
      }
      this.modalRef.dismiss(result);
    }
  }
}
