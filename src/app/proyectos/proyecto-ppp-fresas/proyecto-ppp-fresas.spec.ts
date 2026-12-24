import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProyectoPppFresas } from './proyecto-ppp-fresas';

describe('ProyectoPppFresas', () => {
  let component: ProyectoPppFresas;
  let fixture: ComponentFixture<ProyectoPppFresas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoPppFresas],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoPppFresas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
