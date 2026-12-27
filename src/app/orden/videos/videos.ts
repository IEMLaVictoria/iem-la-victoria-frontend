import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, of, timeout } from 'rxjs';
import { PublicacionesService } from '../../services/publicaciones.service';

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './videos.html',
  styleUrls: ['./videos.css'],
})
export class Videos implements OnInit {
  private readonly pubService = inject(PublicacionesService);

  readonly redActiva = signal('todos');
  private readonly listaBase = signal<any[]>([]);

  readonly videosFiltrados = computed(() => {
    const red = this.redActiva();
    return red === 'todos'
      ? this.listaBase()
      : this.listaBase().filter((v) => String(v?.plataforma || '').toLowerCase() === red);
  });

  ngOnInit(): void {
    this.cargarVideos();
  }

  private cargarVideos(): void {
    if (typeof localStorage !== 'undefined') {
      for (const key of ['iem_videos_redes_cache_v1', 'iem_videos_inicio_v1']) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            this.listaBase.set(parsed.filter((v: any) => v?.activo !== false));
            break;
          }
        } catch {
          // Ignora caché corrupta
        }
      }
    }

    const svc: any = this.pubService;
    if (typeof svc.obtenerVideosRedes === 'function') {
      svc
        .obtenerVideosRedes()
        .pipe(
          timeout(15000),
          catchError(() => of(null)),
        )
        .subscribe((res: any) => {
          if (!res) return;
          const data = Array.isArray(res) ? res : (res?.results ?? []);
          const activos = data.filter((v: any) => v?.activo !== false);
          this.listaBase.set(activos);
          if (typeof localStorage !== 'undefined') {
            try {
              localStorage.setItem('iem_videos_redes_cache_v1', JSON.stringify(activos));
            } catch {
              // Ignora cuota llena
            }
          }
        });
    }
  }

  onImgFallback(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img) img.src = 'assets/Img/PRIMERA.jpg';
  }
}