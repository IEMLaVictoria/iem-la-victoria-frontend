import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, beforeEach, it, expect } from 'vitest';

import { ProyectoDerechosHumanos } from './proyecto-derechos-humanos';

describe('ProyectoDerechosHumanos', () => {
  let component: ProyectoDerechosHumanos;
  let fixture: ComponentFixture<ProyectoDerechosHumanos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoDerechosHumanos],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoDerechosHumanos);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update --mouse-x and --mouse-y CSS variables on mouse move', () => {
    const element = document.createElement('article');
    element.getBoundingClientRect = () =>
      ({
        left: 100,
        top: 50,
        width: 200,
        height: 120,
        right: 300,
        bottom: 170,
        x: 100,
        y: 50,
        toJSON: () => ({}),
      }) as DOMRect;

    const event = {
      currentTarget: element,
      clientX: 160,
      clientY: 95,
    } as unknown as MouseEvent;

    component.onCardMouseMove(event);

    expect(element.style.getPropertyValue('--mouse-x')).toBe('60px');
    expect(element.style.getPropertyValue('--mouse-y')).toBe('45px');
  });

  it('should apply fallback image once on error and hide it on second error', () => {
    const img = document.createElement('img');
    img.src = 'assets/Personajes/Banner/NoExiste.png';

    component.onErrorImagen({ target: img } as unknown as Event);
    expect(img.dataset['fallbackApplied']).toBe('true');
    expect(img.src).toContain('assets/Personajes/Banner/Documentos.png');

    component.onErrorImagen({ target: img } as unknown as Event);
    expect(img.style.display).toBe('none');
  });
});