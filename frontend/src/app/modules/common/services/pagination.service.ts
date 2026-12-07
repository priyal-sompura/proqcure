import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OrganizationService } from './organization.service';

@Injectable({
  providedIn: 'root',
})
export class PaginationService {
  private page: any = 1;
  private limit: any = 20;
  private offset: any;
  private nextPage?: string;
  private previousPage?: string;

  constructor(
    private organizationService: OrganizationService
  ) {
  }

  resetPagination() {
    this.page = 1;    
    this.limit = 20;
    this.offset = null;    
    // Manually trigger the pageChange event to update the UI
    document.getElementById('paginationControls')?.dispatchEvent(new CustomEvent('pageChange', { detail: this.page }));
  }

  pageChange(event: any, count: any, nextPage: string, previousPage: string, updateFunction: Function) {
    this.nextPage = nextPage;
    this.previousPage = previousPage;
    if (event > this.page) {
      this.offset = this.limit * event <= count ? this.limit * event : count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, '')?.replace(/&?page=\d+/, '');
        this.getPagination(url, updateFunction);
      } else {        
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= count ? this.limit * (event - 1) : count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url, updateFunction);

      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, '')?.replace(/&?page=\d+/, '');
        this.getPagination(newurl, updateFunction);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= count ? this.limit * (event - 1) : count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl, updateFunction);
      }
      this.offset = this.limit * (event) <= count ? this.limit * (event) : count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(count: any) {
    const totalEntries = count;
    let startEntry: number;
    let endEntry: number;

    if (this.offset) {
      startEntry = parseInt(this.offset, 10) - parseInt(this.limit, 10) + 1;
      endEntry = parseInt(this.offset, 10);

      if (endEntry >= totalEntries) {
        if (startEntry < 1) {
          startEntry = 1;
          endEntry = Math.min(this.limit, totalEntries);
        } else {
          const offset: any = (parseInt(this.page) - 1) * parseInt(this.limit)
          startEntry = parseInt(offset) + 1;
        }
      }
    } else {
      startEntry = 1;
      endEntry = Math.min(this.limit, totalEntries);
    }
    let showEndEntry;
    if (endEntry <= totalEntries) {
      showEndEntry = endEntry;
    } else {
      showEndEntry = totalEntries
    }
    return `Showing ${startEntry} to ${showEndEntry} of ${totalEntries} entries`;
  }

  private getPagination(url: string, updateFunction: Function) {
    this.organizationService.getPagination(url).subscribe({
      next: (value: any) => {
        value['page'] = this.page;
        value['limit'] = this.limit;
        value['offset'] = this.offset;
        updateFunction.call(null, value);
      },
    })
  }
}