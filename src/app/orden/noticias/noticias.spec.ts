import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Noticias } from './noticias';
import { PublicacionesService } from '../../services/publicaciones.service';

describe('Noticias', () => {
  let component: Noticias;
  let fixture: ComponentFixture<Noticias>;

  const publicacionesMock = {
    obtenerPublicaciones: () =>
      of([
        {
          id: 30,
          tipo: 1,
          titulo: 'Inscripciones abiertas 2027',
          descripcion: 'Toda la información para el nuevo año escolar',
          fecha_creacion: '2026-12-19T10:00:00Z',
        },
        {
          id: 31,
          tipo: 2,
          titulo: 'Comunicado oficial',
          descripcion: 'No debe aparecer en noticias',
        },
      ]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Noticias],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PublicacionesService, useValue: publicacionesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Noticias);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe filtrar solo publicaciones de tipo 1 (noticias)', () => {
    expect(component.noticiasFiltradas().length).toBe(1);
    expect(component.noticiasFiltradas()[0].titulo).toBe('Inscripciones abiertas 2027');
  });

  it('debe filtrar por texto de búsqueda', () => {
    component.busqueda.set('Inscripciones');
    expect(component.noticiasFiltradas().length).toBe(1);

    component.busqueda.set('inexistente');
    expect(component.noticiasFiltradas().length).toBe(0);
  });
});