import { Component, OnInit, OnDestroy, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, of, timeout } from 'rxjs';
import { PublicacionesService } from '../../services/publicaciones.service';

export interface VideoItem {
  id?: number | string;
  titulo?: string;
  descripcion?: string;
  plataforma?: string;
  url?: string;
  urlOriginal?: string;
  url_original?: string;
  embedUrl?: string;
  embed_url?: string;
  miniaturaUrl?: string;
  miniatura_url?: string;
  thumbnail?: string;
  poster?: string;
  imagen?: string;
  archivo_video?: string;
  video_url?: string;
  activo?: boolean;
  orden?: number;
  posicion?: number;
  fecha_creacion?: string;
  fecha?: string;
  _plataforma?: string;
  _thumb?: string;
  _embedSrc?: SafeResourceUrl | null;
  _directVideoUrl?: string;
  _sinThumb?: boolean;
  _parrafos?: string[];
}

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './videos.html',
  styleUrls: ['./videos.css'],
})
export class Videos implements OnInit, OnDestroy {
  private readonly pubService = inject(PublicacionesService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly redActiva = signal('todos');
  readonly videoAbierto = signal<VideoItem | null>(null);
  private readonly listaBase = signal<VideoItem[]>([]);

  readonly videosFiltrados = computed(() => {
    const red = this.redActiva();
    const base =
      red === 'todos'
        ? this.listaBase()
        : this.listaBase().filter((v) => this.normalizarPlataforma(v?.plataforma) === red);

    return base.map((v) => this.enriquecerVideo(v));
  });

  ngOnInit(): void {
    this.cargarVideos();
  }

  ngOnDestroy(): void {
    this.restaurarScrollBody();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.videoAbierto()) {
      this.cerrarReproductor();
    }
  }

  abrirReproductor(video: VideoItem): void {
    this.videoAbierto.set(this.enriquecerVideo(video));
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
  }

  cerrarReproductor(): void {
    this.videoAbierto.set(null);
    this.restaurarScrollBody();
  }

  private restaurarScrollBody(): void {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  private enriquecerVideo(v: VideoItem): VideoItem {
    const plataforma = this.normalizarPlataforma(v?.plataforma);
    const rawUrl = String(v?.urlOriginal || v?.url_original || v?.url || '').trim();
    const directVideo = String(v?.archivo_video || v?.video_url || '').trim();
    const embedRaw = this.resolverEmbedUrl(v, rawUrl, plataforma);
    const thumb = this.resolverMiniaturaVideo(v, rawUrl);

    return {
      ...v,
      _plataforma: plataforma,
      _thumb: thumb,
      _directVideoUrl: this.esVideoDirecto(directVideo || rawUrl) ? (directVideo || rawUrl) : '',
      _embedSrc: embedRaw ? this.sanitizer.bypassSecurityTrustResourceUrl(embedRaw) : null,
      _sinThumb: Boolean(v?._sinThumb),
      _parrafos: this.formatearParrafos(String(v?.descripcion || '')),
    };
  }

  private formatearParrafos(raw: string): string[] {
    const limpio = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!limpio) return [];

    const porSaltos = limpio
      .split(/\n+/)
      .map((linea) => linea.trim())
      .filter(Boolean);

    if (porSaltos.length > 1) {
      return porSaltos;
    }

    return limpio
      .replace(/\s+(Celebramos este logro)/g, '\n$1')
      .replace(/\s+(¡Vuelen alto)/g, '\n$1')
      .replace(/\s+(💚\s*¡Felicitaciones)/g, '\n$1')
      .replace(/\s+(IEM La Victoria\s+Formación)/g, '\n$1')
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
  }

  private cargarVideos(): void {
    if (typeof localStorage !== 'undefined') {
      for (const key of ['iem_videos_redes_cache_v1', 'iem_videos_inicio_v1']) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const limpiados = parsed
              .filter((v: VideoItem) => v?.activo !== false)
              .map((v: VideoItem) => this.sanearVideo(v));
            this.listaBase.set(this.ordenarVideos(limpiados));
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
          const activos = this.ordenarVideos(
            data
              .filter((v: VideoItem) => v?.activo !== false)
              .map((v: VideoItem) => this.sanearVideo(v)),
          );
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

  private sanearVideo(v: VideoItem): VideoItem {
    const esDefecto = (val: unknown) => String(val || '').includes('PRIMERA.jpg');
    return {
      ...v,
      miniaturaUrl: esDefecto(v?.miniaturaUrl) ? '' : v?.miniaturaUrl,
      miniatura_url: esDefecto(v?.miniatura_url) ? '' : v?.miniatura_url,
      thumbnail: esDefecto(v?.thumbnail) ? '' : v?.thumbnail,
      poster: esDefecto(v?.poster) ? '' : v?.poster,
      imagen: esDefecto(v?.imagen) ? '' : v?.imagen,
      _sinThumb: false,
    };
  }

  private ordenarVideos(items: VideoItem[]): VideoItem[] {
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

  private esVideoDirecto(url: string): boolean {
    return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
  }

  private resolverEmbedUrl(video: VideoItem, url: string, plataforma: string): string {
    const explicito = String(video?.embedUrl || video?.embed_url || '').trim();
    if (explicito) return explicito;

    const ytMatch = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch?.[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }

    if (plataforma === 'facebook' && url) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=720`;
    }

    const ttMatch = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
    if (ttMatch?.[1]) {
      return `https://www.tiktok.com/embed/v2/${ttMatch[1]}`;
    }

    return '';
  }

  private resolverMiniaturaVideo(video: VideoItem, url: string): string {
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

    const ytMatch = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch?.[1]) {
      return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
    }

    return '';
  }

  onImgError(event: Event, video: VideoItem): void {
    const img = event.target as HTMLImageElement | null;
    if (video) {
      video._sinThumb = true;
    }
    if (img) {
      img.style.display = 'none';
    }
  }
}