import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProyectoTiempoLibre } from './proyecto-tiempo-libre';

describe('ProyectoTiempoLibre', () => {
  let component: ProyectoTiempoLibre;
  let fixture: ComponentFixture<ProyectoTiempoLibre>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoTiempoLibre],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoTiempoLibre);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
