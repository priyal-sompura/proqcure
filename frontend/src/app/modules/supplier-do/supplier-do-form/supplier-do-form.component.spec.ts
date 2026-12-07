import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierDoFormComponent } from './supplier-do-form.component';

describe('SupplierDoFormComponent', () => {
  let component: SupplierDoFormComponent;
  let fixture: ComponentFixture<SupplierDoFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierDoFormComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SupplierDoFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
