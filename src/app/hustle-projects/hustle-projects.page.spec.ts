import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HustleProjectsPage } from './hustle-projects.page';

describe('HustleProjectsPage', () => {
  let component: HustleProjectsPage;
  let fixture: ComponentFixture<HustleProjectsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(HustleProjectsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
