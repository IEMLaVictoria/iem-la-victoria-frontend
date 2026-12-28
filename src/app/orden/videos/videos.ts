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
    const base =
      red === 'todos'
        ? this.listaBase()
        : this.listaBase().filter((v) => this.normalizarPlataforma(v?.plataforma) === red);

    return base.map((v) => ({
      ...v,
      _plataforma: this.normalizarPlataforma(v?.plataforma),
      _thumb: this.resolverMiniaturaVideo(v),
      _sinThumb: false,
    }));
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
            this.listaBase.set(this.ordenarVideos(parsed.filter((v: any) => v?.activo !== false)));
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
          const activos = this.ordenarVideos(data.filter((v: any) => v?.activo !== false));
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

  private ordenarVideos(items: any[]): any[] {
    return [...items].sort((a, b) => {
      const ordenA = Number(a?.orden ?? a?.posicion ?? 9999);
      const ordenB = Number(b?.orden ?? b?.posicion ?? 9999);
      if (ordenA !== ordenB) return ordenA - ordenB;
      const fechaA = Date.parse(String(a?.fecha_creacion || a?.fecha || '')) || 0;
      const fechaB = Date.parse(String(b?.fecha_creacion || b?.fecha || '')) || 0;
      if (fechaA !== fechaB) return fechaB - fechaA;
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }

  private normalizarPlataforma(raw: unknown): string {
    const val = String(raw || '').trim().toLowerCase();
    if (val.includes('tiktok')) return 'tiktok';
    if (val.includes('insta')) return 'instagram';
    if (val.includes('face') || val === 'fb') return 'facebook';
    if (val.includes('yout') || val === 'yt') return 'youtube';
    return val || 'video';
  }

  private resolverMiniaturaVideo(video: any): string {
    const directa =
      video?.miniaturaUrl ||
      video?.miniatura_url ||
      video?.thumbnail ||
      video?.poster ||
      video?.imagen ||
      '';
    if (directa && !String(directa).includes('PRIMERA.jpg')) {
      return String(directa);
    }

    const url = String(video?.urlOriginal || video?.url_original || video?.url || '');
    const ytMatch = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch?.[1]) {
      return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
    }
    return '';
  }

  onImgError(event: Event, video: any): void {
    const img = event.target as HTMLImageElement | null;
    if (video) {
      video._sinThumb = true;
    }
    if (img) {
      img.style.display = 'none';
    }
  }
}