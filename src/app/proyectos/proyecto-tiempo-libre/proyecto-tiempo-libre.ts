import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-proyecto-tiempo-libre',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './proyecto-tiempo-libre.html',
  styleUrl: './proyecto-tiempo-libre.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProyectoTiempoLibre {
  private readonly destroyRef = inject(DestroyRef);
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

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.dataset['fallbackApplied'] === 'true') {
      return;
    }

    img.dataset['fallbackApplied'] = 'true';
    img.src = this.fallbackImagen;
  }

  onCardMouseMove(event: MouseEvent): void {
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
}