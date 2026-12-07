import { Component, Input, OnDestroy, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { NgbModal, NgbModalRef } from "@ng-bootstrap/ng-bootstrap";


@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.component.html',
})
export class PaginationComponent {
  @Input() public paginationConfig: {
    onPageChangeEvent?(event: any): Promise<boolean> | boolean;
    onPaginationText?(): string;
  };

  constructor() { }

  async pageChangeEvent(event: any): Promise<void> {
    const result =
      this.paginationConfig.onPageChangeEvent === undefined ||
      (await this.paginationConfig.onPageChangeEvent(event));
  }

  paginationText() {
    const result =
      this.paginationConfig.onPaginationText === undefined ||
      (this.paginationConfig.onPaginationText());
    return result;
  }
}