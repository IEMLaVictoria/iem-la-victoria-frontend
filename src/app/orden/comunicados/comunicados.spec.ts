import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Comunicados } from './comunicados';
import { PublicacionesService } from '../../services/publicaciones.service';

describe('Comunicados', () => {
  let component: Comunicados;
  let fixture: ComponentFixture<Comunicados>;

  const publicacionesMock = {
    obtenerPublicaciones: () =>
      of([
        {
          id: 10,
          tipo: 2,
          titulo: 'Circular 012 - Entrega de boletines',
          descripcion: 'Comunicado oficial para padres de familia',
          fecha_creacion: '2026-12-01T08:00:00Z',
        },
        {
          id: 11,
          tipo: 1,
          titulo: 'Noticia general',
          descripcion: 'No debe aparecer en comunicados',
        },
      ]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Comunicados],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PublicacionesService, useValue: publicacionesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Comunicados);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe filtrar solo publicaciones de tipo 2 (comunicados)', () => {
    expect(component.comunicadosFiltrados().length).toBe(1);
    expect(component.comunicadosFiltrados()[0].titulo).toBe('Circular 012 - Entrega de boletines');
  });

  it('debe filtrar por texto de búsqueda', () => {
    component.busqueda.set('boletines');
    expect(component.comunicadosFiltrados().length).toBe(1);

    component.busqueda.set('inexistente');
    expect(component.comunicadosFiltrados().length).toBe(0);
  });
});