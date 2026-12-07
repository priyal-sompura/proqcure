import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialrequisitionComponent } from './materialrequisition.component';

describe('MaterialrequisitionComponent', () => {
  let component: MaterialrequisitionComponent;
  let fixture: ComponentFixture<MaterialrequisitionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialrequisitionComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MaterialrequisitionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
