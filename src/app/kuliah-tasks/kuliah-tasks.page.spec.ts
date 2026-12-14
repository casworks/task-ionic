import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KuliahTasksPage } from './kuliah-tasks.page';

describe('KuliahTasksPage', () => {
  let component: KuliahTasksPage;
  let fixture: ComponentFixture<KuliahTasksPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(KuliahTasksPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
