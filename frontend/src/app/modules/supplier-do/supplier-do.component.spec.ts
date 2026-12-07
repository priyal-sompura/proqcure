import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierDoComponent } from './supplier-do.component';

describe('SupplierDoComponent', () => {
  let component: SupplierDoComponent;
  let fixture: ComponentFixture<SupplierDoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierDoComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SupplierDoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
