import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-proyecto-derechos-humanos',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './proyecto-derechos-humanos.html',
  styleUrl: './proyecto-derechos-humanos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProyectoDerechosHumanos {
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly fallbackImagen = 'assets/Escudovictoria.ico';
  private readonly rafPorElemento = new WeakMap<HTMLElement, number>();
  private readonly framesActivos = new Set<number>();

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const id of this.framesActivos) {
        cancelAnimationFrame(id);
      }
      this.framesActivos.clear();
    });
  }

  onCardMouseMove(event: MouseEvent): void {
    if (!this.isBrowser) {
      return;
    }

    const target = event.currentTarget as HTMLElement | null;
    if (!target) {
      return;
    }

    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const pctX = ((x / rect.width) * 100).toFixed(1);
    const pctY = ((y / rect.height) * 100).toFixed(1);

    const frameAnterior = this.rafPorElemento.get(target);
    if (frameAnterior !== undefined) {
      cancelAnimationFrame(frameAnterior);
      this.framesActivos.delete(frameAnterior);
    }

    const rafId = requestAnimationFrame(() => {
      target.style.setProperty('--mx', `${pctX}%`);
      target.style.setProperty('--my', `${pctY}%`);
      target.style.setProperty('--mouse-x', `${x}px`);
      target.style.setProperty('--mouse-y', `${y}px`);
      this.rafPorElemento.delete(target);
      this.framesActivos.delete(rafId);
    });

    this.rafPorElemento.set(target, rafId);
    this.framesActivos.add(rafId);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) {
      return;
    }

    if (img.dataset['fallbackApplied'] === 'true') {
      img.style.display = 'none';
      return;
    }

    img.dataset['fallbackApplied'] = 'true';
    img.src = this.fallbackImagen;
  }
}