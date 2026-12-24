import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-proyecto-pesv',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './proyecto-pesv.html',
  styleUrl: './proyecto-pesv.css',
})
export class ProyectoPesv {
  onCardMouseMove(event: MouseEvent): void {
    const card = event.currentTarget as HTMLElement | null;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);
  }

  onErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) return;

    img.onerror = null;
    img.src = 'assets/Escudovictoria.ico';
  }
}