import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Celebraciones } from './celebraciones';
import { PublicacionesService } from '../../services/publicaciones.service';

describe('Celebraciones', () => {
  let component: Celebraciones;
  let fixture: ComponentFixture<Celebraciones>;

  const publicacionesMock = {
    obtenerPublicaciones: () =>
      of([
        {
          id: 1,
          tipo: 4,
          titulo: 'Aniversario Institucional',
          descripcion: 'Celebración de la familia victoriana',
          fecha_creacion: '2026-10-15T10:00:00Z',
        },
        {
          id: 2,
          tipo: 1,
          titulo: 'Noticia general',
          descripcion: 'No debe aparecer en celebraciones',
        },
      ]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Celebraciones],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PublicacionesService, useValue: publicacionesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Celebraciones);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe filtrar solo publicaciones de tipo 4 (celebraciones)', () => {
    expect(component.celebracionesFiltradas().length).toBe(1);
    expect(component.celebracionesFiltradas()[0].titulo).toBe('Aniversario Institucional');
  });

  it('debe filtrar por texto de búsqueda', () => {
    component.busqueda.set('victoriana');
    expect(component.celebracionesFiltradas().length).toBe(1);

    component.busqueda.set('inexistente');
    expect(component.celebracionesFiltradas().length).toBe(0);
  });
});