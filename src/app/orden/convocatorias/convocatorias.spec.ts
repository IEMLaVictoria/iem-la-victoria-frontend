import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Convocatorias } from './convocatorias';
import { PublicacionesService } from '../../services/publicaciones.service';

describe('Convocatorias', () => {
  let component: Convocatorias;
  let fixture: ComponentFixture<Convocatorias>;

  const publicacionesMock = {
    obtenerPublicaciones: () =>
      of([
        {
          id: 20,
          tipo: 3,
          titulo: 'Convocatoria Consejo Estudiantil 2027',
          descripcion: 'Inscripciones abiertas para representantes',
          fecha_creacion: '2026-11-12T09:00:00Z',
        },
        {
          id: 21,
          tipo: 2,
          titulo: 'Comunicado oficial',
          descripcion: 'No debe aparecer en convocatorias',
        },
      ]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Convocatorias],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PublicacionesService, useValue: publicacionesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Convocatorias);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe filtrar solo publicaciones de tipo 3 (convocatorias)', () => {
    expect(component.convocatoriasFiltradas().length).toBe(1);
    expect(component.convocatoriasFiltradas()[0].titulo).toBe(
      'Convocatoria Consejo Estudiantil 2027',
    );
  });

  it('debe filtrar por texto de búsqueda', () => {
    component.busqueda.set('Consejo');
    expect(component.convocatoriasFiltradas().length).toBe(1);

    component.busqueda.set('inexistente');
    expect(component.convocatoriasFiltradas().length).toBe(0);
  });
});