import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { OrganizationService } from '../common/services/organization.service';
import { BehaviorSubject, Subscription } from 'rxjs';
import { environment } from 'src/environments/environment';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { SuggestionsService } from '../common/services/suggestions.service';
import Adapter from 'src/app/proqcure/kt/_utils/ckeditorAdapterUtils';

@Component({
  selector: 'app-suggestions',
  templateUrl: './suggestions.component.html',
  styleUrls: ['./suggestions.component.scss']
})

export class SuggestionsComponent implements OnInit {

  public Editor = ClassicEditor;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  orgSubscribe: any;
  currentDate = new Date();
  userAccess: any;
  userSubscribe: any;
  suggestionForm: FormGroup;
  currentUser: any = localStorage.getItem(`${environment.appVersion}-${environment.USERDATA_KEY}`);
  p: any = 1;
  edit = false;
  requestId: number;
  isFileChange: boolean = false;
  isLoading$: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(false);
  isLoading: boolean;
  organizations: any;
  listsuggestions: any;
  itemPerPage: any = 10;
  requestservice: any;
  authData: any;
  isDescendingId: any;
  isDescending: boolean;
  nextPage: any;
  previousPage: any;
  offset: any;
  page: any = 1;
  limit: any;
  paginationConfig = {
    onPageChangeEvent: (event: any) => this.pageChange(event),
    onPaginationText: () => this.getPaginationText()
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private suggestionsservice: SuggestionsService,
    private organizationService: OrganizationService,
  ) {
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.ngOnInit();
    });
  }

  ngOnInit() {
   this.initForm() 
    this.authData = JSON.parse(this.currentUser);
    this.listSuggestions();
    this.userSubscribe = this.organizationService.getUserAccess().subscribe((data: any) => {
      this.userAccess = data?.artifact
    })
  }

  initForm() {
    this.suggestionForm = this.fb.group({
      organization: new FormControl(null, Validators.required),
      user: new FormControl(null, Validators.required),
      suggestion: new FormControl(null, Validators.required),
    });
  }

  saveSettings() {
    this.suggestionForm.get('organization')?.setValue(this.currentOrgId);
    this.suggestionForm.get('user')?.setValue(this.authData.user_id);
    if(this.suggestionForm.valid){
      this.suggestionsservice.createSuggestions(this.suggestionForm.value).subscribe({
        next: (value) => {
          this.listSuggestions();
          this.cdr.detectChanges();
        }, error: (err) => {
        },
      });
      this.suggestionForm.reset()
    }else{
      this.suggestionForm.markAllAsTouched()
    }
  }

  listSuggestions() {
    this.suggestionsservice.listSuggestions().subscribe({
      next: (value) => {
        this.page = 1;
        const queryString = value?.next?.split('?')[1];
        const queryParams = new URLSearchParams(queryString);
        this.limit = queryParams.get('limit') ?? 20;
        this.offset = queryParams.get('offset');
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.listsuggestions = value;
        this.cdr.detectChanges()
      }, error(err) {
      },
    })
  }

  toggleSorting(Id: any) {
    if (this.isDescendingId != Id) {
      this.isDescending = true;
    } else {
      this.isDescending = !this.isDescending;
    }
    this.isDescendingId = Id;
  }

  trigger() {
    this.organizationService.triggerEventOrg();
  }

  onReady(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
      return new Adapter(loader, editor.config);;
    };
  }

  pageChange(event?: any) {
    if (event > this.page) {
      this.offset = this.limit * event <= this.listsuggestions.count ? this.limit * event : this.listsuggestions.count;
      if (event === 1) {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        console.log(event);
        this.getPagination(url);
      } else {
        const url = this.nextPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.listsuggestions.count ? this.limit * (event - 1) : this.listsuggestions.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(url);
      }
    }
    else if (event < this.page) {
      if (event === 1) {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/)?.replace(/&?page=\d+/, '');
        this.getPagination(newurl);
      } else {
        const newurl = this.previousPage?.replace(/limit=\d+/, `limit=${this.limit}`)?.replace(/offset=\d+/, `offset=${this.limit * (event - 1) <= this.listsuggestions.count ? this.limit * (event - 1) : this.listsuggestions.count}`)?.replace(/page=\d+/, `page=${event}`);
        this.getPagination(newurl);
      }
      this.offset = this.limit * (event) <= this.listsuggestions.count ? this.limit * (event) : this.listsuggestions.count;
    }
    this.page = event;
    return true;
  }

  getPaginationText(): string {
    const totalEntries = this.listsuggestions?.count;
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
    return `Showing ${startEntry} to ${endEntry} of ${totalEntries} entries`;
  }

  getPagination(url: any) {
    this.organizationService.getPagination(url).subscribe({
      next: (value) => {
        this.listsuggestions = value;
        this.nextPage = value.next;
        this.previousPage = value.previous;
        this.cdr.detectChanges();
      },
    })
  }
}
