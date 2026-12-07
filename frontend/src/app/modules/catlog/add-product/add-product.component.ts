import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { OrganizationService } from '../../common/services/organization.service';
import { ProductService } from '../../common/services/product.service';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import Adapter from 'src/app/proqcure/kt/_utils/ckeditorAdapterUtils';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { Router } from '@angular/router';
import { CategoriesService } from '../../common/services/categories.service';
import { SweetAlertOptions } from 'sweetalert2';
import { AlertService } from '../../common/services/alert.service';
import { Select2UpdateEvent } from 'ng-select2-component';
import { RoutingUtil } from 'src/app/proqcure/kt/_utils/routingUtils';
import { SetUpService } from '../../common/services/set-up.service';
import { SearchComponent } from 'src/app/proqcure/kt/components/search/search.component';

declare var Razorpay: any;

@Component({
  selector: 'app-add-product',
  templateUrl: './add-product.component.html',
  styleUrls: ['./add-product.component.scss'],
})
export class AddProductComponent implements OnInit {
  public Editor = ClassicEditor;
  numberOfQuantity: number = 1;
  overlay: any;
  selectedTabContent: string = 'General';
  showDiscountElement = '1';
  ProductIdId: number;
  textareaControl: FormControl = new FormControl('');
  productForm: FormGroup;
  buyNow: boolean = true;
  mediaForm: FormGroup;
  newStatus: any[] = [
    { value: 1, label: 'Active' },
    { value: 2, label: 'Inactive' }
  ];
  productId: Number;
  isEdit: boolean = false;
  image: any;
  isView: boolean = false;
  searchCategories:any;
  selectedTabId: number = 1
  productretrive: any;
  items: { dropdownValue: string, inputValue: string }[] = [{ dropdownValue: '', inputValue: '' }];
  keyCounter = 0;
  avatarImage: string;
  avatarImageBase64string: string | ArrayBuffer | null;
  createProductlist: any;
  currentOrgId = Number(localStorage.getItem('Org_Id'));
  vandorlist: any;
  orgSubscribe: any;
  userSubscribe: any;
  userAccess: any;
  newCategorieslist: any[];
  texclasslist: any;
  newTexclasslist: any[];
  newProductvariationlist: any[];
  productvariationlist: any;
  categorieslist: any;
  categoryDtails: any;
  jobDtails: any;
  newListTexclass: any[];
  media_delete_ids: any = [];
  classError: any = false;
  variationError: any = false;
  images: any = true;
  payload: any;
  checkedIds: any = [];
  uploadedFiles: any = [];
  publishedCategoryStatus = 1;
  taxclass: any;
  selectedProductAddon: any;
  newAddonProducts: any[];
  addon: any;
  errorAddon: boolean;
  currentCompany: any;
  selectedvariation: any[] = [];
  razorpayOptions: { key: string; amount: string; currency: string; name: string; description: string; image: string; order_id: string; handler: (response: any) => void; prefill: { email: string; contact: string; }; notes: { product_addon_id: string }; };
  categoryError: boolean = false;
  variationErrorMsg: any;
  taxClassErrorMsg: string;
  variationDeleteIds: number[] = [];
  taxDeleteIds: number[] = [];
  constructor(
    private fb: FormBuilder,
    private productservice: ProductService,
    private organizationService: OrganizationService,
    private categoryservice: CategoriesService,
    private setUpService: SetUpService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private alert: AlertService,
    private routingutil: RoutingUtil
  ) {
    this.orgSubscribe = this.organizationService.org$.subscribe(() => {
      this.getCategorylist();
    });

    this.function()
  }

  ngOnInit() {
    let companyData = localStorage.getItem('organization');
    let currentCompany = JSON.parse(companyData ? companyData : "")
    this.currentCompany = currentCompany;
    specifications: this.fb.array([], this.duplicateSpecificationValidator());
      this.productId = Number(this.router.url.split('products/')[1].split('/')[0]);
    this.initForm();

    this.getCategorylist();
    this.getTaxClassList()
    this.getProductvariationlist();
    this.loadRazorpayScript();
    if (this.productId) {
      this.getProductRetrieve(this.productId)
    } else {
      this.productForm.get('allow_back_orders')?.setValue(true);
      this.productForm.get('is_physical_product')?.setValue(true);
      this.productForm.get('discount_type')?.setValue('1');
    }
  }

  onDiscountTypeChange(event: any) {
    const selectedDiscountType = typeof event === 'string' ? event : (event?.target as HTMLInputElement)?.value;
    const discountValueControl = this.productForm.get('discount_value');
    if (discountValueControl) {
      discountValueControl.reset();
      discountValueControl.clearValidators();
      discountValueControl.updateValueAndValidity();
    }
    if (selectedDiscountType === '1') {
      this.productForm.removeControl('discount_value');
    } else {
      if (!this.productForm.contains('discount_value')) {
        this.productForm.addControl('discount_value', new FormControl());
      }
      if (selectedDiscountType === '2') {
        const discountValueControl = this.productForm.get('discount_value');
        if (discountValueControl) {
          discountValueControl.setValidators([Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/), Validators.min(0), Validators.max(100)]);
        }
      } else if (selectedDiscountType === '3') {
        const discountValueControl = this.productForm.get('discount_value');
        if (discountValueControl) {
          discountValueControl.setValidators([Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]);
        }
      }
    }
    this.showDiscountElement = selectedDiscountType;
  }

  filterOptions(): any[] {
    let filteredOptions = this.newProductvariationlist;
    this.selectedvariation.forEach((id: any) => {
      filteredOptions = filteredOptions?.filter((option: any) => option.value !== id);
    });
    return filteredOptions;
  }

  addQuantity(action: 'increase' | 'decrease'): void {
    if (action === 'increase') {
      this.numberOfQuantity++;
    } else if (action === 'decrease' && this.numberOfQuantity > 1) {
      this.numberOfQuantity--;
    }
  }
  getObjectById(id: any, object: any) {
    return object.find((obj: any) => obj.id === id);
  }
  getSelectedProductInfo(): any {
    return {
      quantity: this.numberOfQuantity,
      product_addon: this.selectedProductAddon,
      payable_amount: this.getObjectById(this.selectedProductAddon, this.addon)?.price * this.numberOfQuantity
    };
  }

  toggleCheckbox(event: any, id: number) {
    const index = this.checkedIds?.indexOf(id);
    if (index !== -1) {
      this.checkedIds?.splice(index, 1);
    } else {
      this.checkedIds?.push(id);
    }
    this.productForm.get('category')?.setValue(this.checkedIds)
  }

  getCategorylist() {
    this.categoryservice.getCategories(undefined,undefined,true).subscribe({
      next: (response: any) => {
        if (response && Array.isArray(response.results)) {
          this.categorieslist = response.results;
          this.newCategorieslist = this.organizationService.convertToValueLabelArray(this.categorieslist, 'id', 'name');
          this.cdr.detectChanges();
        } else {

        }
        if (this.categoryDtails) {
          this.productForm.patchValue({ category_list: this.jobDtails.category_list });
        }
      },
      error: () => {
      }, complete: () => {
        if (this.productretrive?.category) {
          this.productForm.get('category')?.setValue(this.productretrive?.category);
        }
      }
    });
  }

  getTaxClassList() {
    this.setUpService.gettaxclass(undefined, undefined, true).subscribe({
      next: (response: any) => {
        this.taxclass = response.results;
        if (response && Array.isArray(response.results)) {
          this.newListTexclass = this.organizationService.convertToValueLabelArray(response.results, 'id', 'name');
          this.cdr.detectChanges();
        }
      },
      error: () => {
      }, complete: () => {
      }
    });
  }

  search(searchComponent: SearchComponent) {
    this.searchCategories = searchComponent.searchText;
  }

  getProductvariationlist() {
    this.productservice.getproducvariation(true).subscribe({
      next: (response: any) => {
        this.productvariationlist = response.results;
        if (response && Array.isArray(response.results)) {
          this.newProductvariationlist = this.productservice.convertToValueLabelArray(this.productvariationlist, 'id', 'name');
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
      }
    });
  }

  validateObject(obj: any) {
    return obj?.quantity > 0 && typeof obj.payable_amount === 'number' && obj.product_addon !== undefined;
  }
  initRazorpay() {
    // Your Razorpay initialization code here (if required)
    // No need to initialize Razorpay here for this example
  }
  loadRazorpayScript() {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      this.initRazorpay();
    };
    document.head.appendChild(script);
  }

  function() {
    this.razorpayOptions = {
      key: 'rzp_test_rHoTWMfMU4y3ax',
      amount: '',
      currency: '',
      name: 'BNB Run',
      description: 'Subscription Payment',
      image: 'https://seeklogo.com/images/T/twitter-x-logo-0339F999CF-seeklogo.com.png?v=638258077460000000',
      order_id: '',
      handler: (response: any) => {
        const body = {
          "product_addon": this.selectedProductAddon,
          "razorpay_payment_id": response.razorpay_payment_id,
          "organization_id": this.currentOrgId
        };
        this.productservice.createProductAddonsPayment(body).subscribe({
          next: (value) => {

          }, error(err) {

          },
        })
      },
      prefill: {
        email: '',
        contact: '',
      },
      notes: {
        product_addon_id: ''
      },
    };
  }

  initForm() {
    this.productForm = this.fb.group({
      organization_id: new FormControl(this.currentOrgId, Validators.required),
      category: new FormControl(null, Validators.required),
      products_tax_class: this.fb.array([this.createClass()]),
      product_variations: this.fb.array([this.createVariation()]),
      image: new FormControl(null),
      status: new FormControl(1, Validators.required),
      discount_type: new FormControl('1', Validators.required),
      discount_value: new FormControl(null),
      price: new FormControl(null, Validators.required),
      sku: new FormControl(null, Validators.required),
      uom: new FormControl(null, Validators.required),
      name: new FormControl(null, Validators.required),
      //meta_title: new FormControl(null, Validators.required),
      allow_back_orders: new FormControl(true, Validators.required),
      is_physical_product: new FormControl(true, Validators.required),
      //meta_description: new FormControl(null),
      //meta_tag_keywords: new FormControl(null),
      description: new FormControl(null, Validators.required),
      supplier: new FormControl(this.currentCompany.id),


    });

    this.mediaForm = this.fb.group({
      product: new FormControl(null),
      image: new FormControl(null),
    });
    this.productForm.get('product_variations')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.variationErrorMsg = '';
      },
    });
    this.productForm.get('price')?.valueChanges.subscribe({
      next:(value:any)=> {
        if(value < 0){
          this.productForm.get('price')?.setValue('')
        }
      },
    });
    this.productForm.get('products_tax_class')?.valueChanges.subscribe({
      next:(value:any)=> {
        this.taxClassErrorMsg = '';
      },
  });

    const desc: any = this.productForm?.get('description')?.valueChanges.subscribe((val) => {
      if(val != null){
      this.cdr.detectChanges()
      }
    });
  }


  get specifications(): FormArray {
    return this.productForm.get('specifications') as FormArray;
  }

  addSpecification(): void {
    this.specifications.push(this.fb.group({
      name: ['', Validators.required],
      variation: ['']
    }));
  }
  removeSpecification(index: number): void {
    this.specifications.removeAt(index);
  }


  showContent(content: string) {
    this.selectedTabContent = content;
  }

  onReady(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
      return new Adapter(loader, editor.config);;
    };
  }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.avatarImage = `url(${reader.result as string}`;
        this.avatarImageBase64string = reader.result;
        this.productForm.get('image')?.setValue(reader.result);
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  handleFileUpload(event: any): void {
    const files = event.target.files;
    const maxFilesAllowed = 5;
    if (files && files.length > 0) {
      if (!this.uploadedFiles) {
        this.uploadedFiles = [];
      }
      if (this.uploadedFiles.length + files.length > maxFilesAllowed) {
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          timer: 5000,
          title: 'You can only upload up to 5 files at a time.'
        };
        this.alert.showAlert(options)
        return;
      }
      let filesProcessed = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        reader.onloadend = () => {
          const fileInfo = {
            index: i,
            fileName: file.name,
            image: reader.result,
          };
          this.uploadedFiles.push(fileInfo);
          filesProcessed++;
          if (filesProcessed === files.length) {
            this.image = true;
            this.cdr.detectChanges();
          }
        };
        reader.readAsDataURL(file);
      }
    }
  }


  removeFile(index: number): void {
    if (this.uploadedFiles && this.uploadedFiles.length > index) {
      this.uploadedFiles.splice(index, 1);
      this.image = this.uploadedFiles.length > 0;
    }
  }

  downloadfile(item: any) {
    const fileUrl: any = item.fileName;
    const newFileName = item.fileName;
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = '_blank';
    link.download = newFileName;
    link.click();
  }

  updateProduct(id: any) {
    if (this.productForm.status == "VALID") {
      let body = {
        ...this.productForm.value,
        id: this.productId,
      };

      if (this.media_delete_ids?.length > 0) {
        body.media_delete_ids = this.media_delete_ids;
      }

      if (this.uploadedFiles) {
        body = {
          ...body,
          multiple_images: this.convertArray(this.uploadedFiles).map(({ image }: { image: any }) => ({ image })),
        };
      }
      this.productservice.updateProduct(body, this.productId).subscribe((data) => {
        this.productretrive = data.results;
        const options: SweetAlertOptions = {
          toast: true,
          position: 'top',
          showConfirmButton: false,
          icon: 'success',
          timer: 5000,
          title: 'Product updated successfully'
        };
        this.alert.showAlert(options)
        this.router.navigateByUrl(`catlog/products`);
        return true;
      });
    } else {
      this.productForm.markAllAsTouched();
    }
  }

  convertArray(array: any) {
    const filteredArray = array.filter((item: any) => !item.hasOwnProperty('id'));
    return filteredArray;
  }

  deleteImage(index: number): void {
    if (this.uploadedFiles && this.uploadedFiles.length > index) {
      if (this.uploadedFiles[index]?.id) {
        this.media_delete_ids.push(this.uploadedFiles[index]?.id)
      }
      this.uploadedFiles.splice(index, 1);
      this.cdr.detectChanges();
    }
  }

  getProductRetrieve(id: any) {
    this.productservice.getProductRetrieve(this.productId).subscribe({
      next: (value) => {
        this.productretrive = value
        this.productForm.patchValue(value);
        if(value?.category?.length > 0){
          this.checkedIds = value?.category
        }
        if (this.productId) {
          this.productForm.patchValue({ category_list: this.jobDtails?.category_list });
        }
        if (this.productretrive?.discount_type) {
          this.showDiscountElement = this.productretrive.discount_type.toString();
          this.productForm.get('discount_type')?.setValue(this.productretrive.discount_type.toString());
        }

        for (const media of value?.product_media) {
          this.uploadedFiles.push({
            fileName: media.fileName,
            image: media.image,
            id: media.id
          });
        }
        this.patchDataToFormArray(value.products_tax_class);
        this.removeItem(0,false)
        this.patchFormArray(value.product_variations);
        this.removeVariation(0,false)
        if (value.image != null) {
          this.avatarImage = `url(${value.image})`
        }
        this.cdr.detectChanges();
      }, error(err) {
      },complete:()=> {
      },
    });
  }





  createProduct(body: any) {
    if (this.uploadedFiles) {
      body = {
        ...body,
        multiple_images: this.uploadedFiles.map(({ image }: { image: any }) => ({ image })),
      };
    }
    this.productservice.createProduct(body).subscribe((data: any) => {
      this.createProductlist = data.results;
      const options: SweetAlertOptions = {
        toast: true,
        position: 'top',
        showConfirmButton: false,
        icon: 'success',
        timer: 5000,
        title: 'Product created successfully'
      };
      this.alert.showAlert(options);
      this.cdr.detectChanges();
      this.router.navigateByUrl(`catlog/products`);
    });
  }

  patchFormArray(variations: any[]) {
    if (!variations || !Array.isArray(variations)) {
        return;
    }
    const variationControls = this.productForm.get('product_variations') as FormArray;
    variations.forEach(variation => {
        variationControls.push(this.createVariation(variation));
    });
}


  patchDataToFormArray(data: any[]): void {
    if (!data || !Array.isArray(data)) {
      return;
    }
    const taxClassArray = this.productForm?.get('products_tax_class') as FormArray;
    if (taxClassArray) {
      data.forEach((item) => {
        taxClassArray.push(this.createClass(item));
      });
    }
  }

  update(key: any, event: Select2UpdateEvent<any>, type: any, index?: any) {
    if (key === 'tax_class') {
      const selectedValue = this.findPercentageById(event.value, this.taxclass)
      const formGroup = this.taxClassArray?.at(index) as FormGroup;
      formGroup.get('value')?.setValue(selectedValue);
    } else if (key === 'addon') {
      this.selectedProductAddon = event.value
    } else if (key === 'product_variations') {
      if (event.value) {
        this.selectedvariation[index] = event.value
      }
    }
  }


  findPercentageById(idToFind: number, data: any): number | undefined {
    const foundItem = data.find((item: any) => item.id === idToFind);
    return foundItem ? foundItem.value : undefined;
  }

  submit() {
    if(this.checkedIds?.length > 0){
      this.categoryError = false;
    }
    if (this.avatarImageBase64string) {
      this.images = true
      this.productForm.get('image')?.setValue(this.avatarImageBase64string);
      this.payload = this.productForm.value;
    } else {
      this.images = false;
      const keyToRemove = 'image';
      delete this.productForm.value[keyToRemove];
      this.payload = this.productForm.value;
    }

    let payload = this.productForm.value;
    if (this.variationDeleteIds?.length > 0) {
      payload.variation_delete_ids = this.variationDeleteIds 

    }
    if (this.taxDeleteIds?.length > 0) {
      payload.tax_delete_ids = this.taxDeleteIds 

    }
    if (this.productForm.valid) {
      if (this.productForm.value['discount_type'] === '1') {
        const { discount_value, ...payloadWithoutDiscountValue } = payload;
        payload = payloadWithoutDiscountValue;
      }
    }
    this.validateClassConditions();
    this.validateVariationConditions();
    if (this.productId) {
      if (this.productForm.status === 'VALID' && !this.classError && !this.variationError) {
        this.updateProduct(payload);
      } else {
        if (this.checkedIds?.length === 0) {
          this.categoryError = true;
        }
        this.productForm.markAllAsTouched();
        return false;
      }
      return true;
    } else {

      this.productForm.get('organization_id')?.setValue(this.currentOrgId);
      if (this.productForm.status === 'VALID' && !this.classError && !this.variationError) {
        this.createProduct(payload);
      } else {
        if (this.checkedIds?.length === 0) {
          this.categoryError = true;
        }
        this.productForm.markAllAsTouched();
        return false;
      }
    }
  }

  createVariation(item?: any): FormGroup {

    return this.fb.group({
      id: new FormControl(item?.id ?? null),
      product_specification: new FormControl(item?.product_specification ?? ''),
      product_variations_value: new FormControl(item?.value ?? ''),
    });
  }

  addVariation() {
    const newItem = this.fb.group({
      product_specification: ['', Validators.required],
      product_variations_value: ['', Validators.required]
    });
    this.taxVariationArray?.push(newItem);
  }

  get taxVariationArray(): FormArray | null {
    return this.productForm?.get('product_variations') as FormArray | null;
  }

  removeVariation(index: number,type:any=true) {
    const variationId = this.taxVariationArray?.at(index)?.get('id')?.value;
    if (variationId && type) {
      this.variationDeleteIds.push(variationId);
    }
    if (this.taxVariationArray!.length > 1) {
      this.taxVariationArray?.removeAt(index);
    }
  }
    validateVariationConditions() {
    this.variationError = false;
    const variationsSet = new Set(); // Use a Set to keep track of unique product variations

    this.taxVariationArray?.controls.forEach((item: AbstractControl) => {
      const title = item.get('product_specification')?.value;
      const condition = item.get('product_variations_value')?.value;
      if (!title || title === '' || !condition || condition === '') {
        this.variationError = true;
        this.variationErrorMsg =  `Please complete your product specification all conditions!`
        return;
      }
      if (variationsSet.has(title)) {
        this.variationError = true;
        this.variationErrorMsg =  `Duplicate product specification not allowed!`
        return;
      } else {
        variationsSet.add(title);
      }
    });
  }


  getVariationJson() {
    const jsonData: any = [];
    this.taxVariationArray?.controls.forEach((item: AbstractControl) => {
      jsonData.push(item.value);
    });
    return jsonData;
  }

  createClass(item?: any): FormGroup {
    return this.fb.group({
      id: new FormControl(item?.id ?? null),
      tax_class: new FormControl(item?.tax_class ?? ''),
      value: new FormControl(item?.value ?? ''),
    });
  }

  addItem() {
    const newItem = this.fb.group({
      tax_class: '',
      value: '',
    });
    this.taxClassArray?.push(newItem);
  }

  validateClassConditions() {
    this.classError = false;
    const taxClassSet = new Set(); // Use a Set to keep track of unique product variations
    this.taxClassArray?.controls.forEach((item: AbstractControl) => {
      const title = item.get('tax_class')?.value;
      const condition = item.get('value')?.value;
      if (!title || title === '' || !condition || condition === '') {
        this.classError = true;
        this.taxClassErrorMsg = `Please complete your tax
        class all conditions!`
        return;
      }
      if (taxClassSet.has(title)) {
        this.classError = true;
        this.taxClassErrorMsg =  `Duplicate tax class Not allowed!`
        return;
      } else {
        taxClassSet.add(title);
      }
    });
  }
  get taxClassArray(): FormArray | null {
    return this.productForm?.get('products_tax_class') as FormArray | null;
  }

  removeItem(index: number,type:any=true) {
    const taxclassId = this.taxClassArray?.at(index)?.get('id')?.value;
    if (taxclassId && type) {
      this.taxDeleteIds.push(taxclassId);
    }
    if (this.taxClassArray!.length > 1) {
      this.taxClassArray?.removeAt(index);
    }
  }

  getFormDataAsJson() {
    const jsonData: any = [];
    this.taxClassArray?.controls.forEach((item: AbstractControl) => {
      jsonData.push(item.value);
    });
    return jsonData;
  }
 duplicateSpecificationValidator(): ValidatorFn {
    return (formArray: AbstractControl): ValidationErrors | null => {
      const controls = (formArray as FormArray).controls;
      const names = controls.map(control => control.get('name')?.value);
      const duplicates = names.map((name, index) => names.indexOf(name) !== index);
      const hasDuplicates = duplicates.some(isDuplicate => isDuplicate);

      return hasDuplicates ? { duplicateName: duplicates } : null;
    };
  }

  hasDuplicateproductVar(currentValue: any, index: number): boolean {
    const productVariations = this.taxVariationArray?.controls
    .map((control, i) => i !== index ? control.get('product_specification')?.value : null)
    .filter(value => value !== null) || [];

    return productVariations.includes(currentValue);
}
}
