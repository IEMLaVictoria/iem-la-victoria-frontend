import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProyectoPesv } from './proyecto-pesv';

describe('ProyectoPesv', () => {
  let component: ProyectoPesv;
  let fixture: ComponentFixture<ProyectoPesv>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProyectoPesv],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ProyectoPesv);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update CSS variables on card mouse move', () => {
    const card = document.createElement('article');
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 20,
      width: 200,
      height: 100,
      right: 210,
      bottom: 120,
      x: 10,
      y: 20,
      toJSON: () => {},
    });

    const event = {
      currentTarget: card,
      clientX: 60,
      clientY: 70,
    } as unknown as MouseEvent;

    component.onCardMouseMove(event);

    expect(card.style.getPropertyValue('--mx')).toBe('50px');
    expect(card.style.getPropertyValue('--my')).toBe('50px');
  });

  it('should set fallback image on error', () => {
    const img = document.createElement('img');
    img.onerror = () => {};

    const event = { target: img } as unknown as Event;

    component.onErrorImagen(event);

    expect(img.onerror).toBeNull();
    expect(img.getAttribute('src')).toBe('assets/Escudovictoria.ico');
  });
});