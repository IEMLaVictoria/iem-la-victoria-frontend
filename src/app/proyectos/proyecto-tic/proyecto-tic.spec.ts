import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProyectoTic } from './proyecto-tic';

describe('ProyectoTic', () => {
  let component: ProyectoTic;
  let fixture: ComponentFixture<ProyectoTic>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoTic],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoTic);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
