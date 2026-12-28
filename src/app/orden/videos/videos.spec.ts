import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Videos } from './videos';
import { PublicacionesService } from '../../services/publicaciones.service';

describe('Videos', () => {
  let component: Videos;
  let fixture: ComponentFixture<Videos>;

  const publicacionesMock = {
    obtenerPublicaciones: () => of([]),
    obtenerVideosRedes: () =>
      of([
        {
          id: 1,
          titulo: 'Recorrido sede principal',
          descripcion: 'Reel institucional',
          plataforma: 'tiktok',
          activo: true,
        },
        {
          id: 2,
          titulo: 'Acto cívico',
          descripcion: 'Transmisión en vivo',
          plataforma: 'youtube',
          activo: true,
        },
      ]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Videos],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: PublicacionesService, useValue: publicacionesMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Videos);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe filtrar videos por red social', () => {
    expect(component.videosFiltrados().length).toBe(2);

    component.redActiva.set('tiktok');
    expect(component.videosFiltrados().length).toBe(1);
    expect(component.videosFiltrados()[0].titulo).toBe('Recorrido sede principal');
  });
});