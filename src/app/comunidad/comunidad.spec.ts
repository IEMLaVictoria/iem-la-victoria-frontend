import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { Comunidad } from './comunidad';

describe('Comunidad', () => {
  let component: Comunidad;
  let fixture: ComponentFixture<Comunidad>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Comunidad],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Comunidad);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe renderizar las fichas de Transporte Escolar y PAE en servicios', () => {
    component.seccionActiva = 'servicios';
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Transporte Escolar');
    expect(texto).toContain('Ruta 1');
    expect(texto).toContain('Ruta 2');
    expect(texto).toContain('Programa de Alimentación Escolar (PAE)');
  });
});