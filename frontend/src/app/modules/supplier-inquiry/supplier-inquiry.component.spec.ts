import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierInquiryComponent } from './supplier-inquiry.component';

describe('SupplierInquiryComponent', () => {
  let component: SupplierInquiryComponent;
  let fixture: ComponentFixture<SupplierInquiryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierInquiryComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SupplierInquiryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
