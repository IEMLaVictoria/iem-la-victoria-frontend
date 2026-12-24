import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';

import { ProyectoPegr } from './proyecto-pegr';

describe('ProyectoPegr', () => {
  let component: ProyectoPegr;
  let fixture: ComponentFixture<ProyectoPegr>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoPegr],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoPegr);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose institutional PEGR metadata, four sedes, two risk axes, and contact info', () => {
    expect(component.institucion).toBe('Institución Educativa Municipal La Victoria');
    expect(component.ubicacion).toBe('Corregimiento de Catambuco, Pasto');
    expect(component.sedes).toHaveLength(4);
    expect(component.ejes.map((e) => e.id)).toEqual(['fisicos', 'psicosociales']);
    expect(component.contacto.correo).toBe('cemvictoria@sempasto.gov.co');
  });

  it('should render PEGR heading and sede names in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';

    expect(text).toContain('Plan Escolar de Gestión del Riesgo (PEGR)');
    expect(text).toContain('Sede La Victoria (Principal)');
    expect(text).toContain('Sede Santa María');
    expect(text).toContain('Sede Cruz de Amarillo');
    expect(text).toContain('Sede San Antonio de Acuyuyo');
  });
});