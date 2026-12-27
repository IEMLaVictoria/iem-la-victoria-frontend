import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of, timeout } from 'rxjs';
import { PublicacionesService } from '../../services/publicaciones.service';

@Component({
  selector: 'app-celebraciones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './celebraciones.html',
  styleUrls: ['./celebraciones.css'],
})
export class Celebraciones implements OnInit {
  private readonly pubService = inject(PublicacionesService);

  readonly cargando = signal(true);
  readonly busqueda = signal('');
  readonly anioSeleccionado = signal('todos');
  private readonly listaBase = signal<any[]>([]);

  readonly aniosDisponibles = computed(() => {
    const anios = new Set<string>();
    for (const item of this.listaBase()) {
      const anio = this.extraerAnio(item);
      if (anio) anios.add(anio);
    }
    return Array.from(anios).sort((a, b) => Number(b) - Number(a));
  });

  readonly celebracionesFiltradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const anio = this.anioSeleccionado();
    return this.listaBase().filter((item) => {
      const coincideAnio = anio === 'todos' || this.extraerAnio(item) === anio;
      const coincideTexto =
        !q ||
        String(item?.titulo || '').toLowerCase().includes(q) ||
        String(item?.descripcion || '').toLowerCase().includes(q);
      return coincideAnio && coincideTexto;
    });
  });

  ngOnInit(): void {
    this.cargarCelebraciones();
  }

  private cargarCelebraciones(): void {
    const cached = this.leerCachePublicaciones();
    if (cached.length > 0) {
      this.procesar(cached);
    }

    this.pubService
      .obtenerPublicaciones()
      .pipe(
        timeout(15000),
        catchError(() => of(null)),
      )
      .subscribe((res: any) => {
        if (res) {
          const data = Array.isArray(res) ? res : (res?.results ?? []);
          this.guardarCachePublicaciones(data);
          this.procesar(data);
        }
        this.cargando.set(false);
      });
  }

  private leerCachePublicaciones(): any[] {
    if (typeof localStorage === 'undefined') return [];
    for (const key of ['iem_publicaciones_cache_v1', 'publicaciones_iem']) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Ignora caché corrupta
      }
    }
    return [];
  }

  private guardarCachePublicaciones(data: any[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('iem_publicaciones_cache_v1', JSON.stringify(data));
    } catch {
      // Ignora cuota llena
    }
  }

  private procesar(data: any[]): void {
    const filtradas = data
      .filter((p: any) => Number(p?.tipo) === 4)
      .map((p: any) => ({
        ...p,
        _img: this.obtenerImagenPrincipal(p),
      }))
      .sort((a: any, b: any) => this.obtenerTimestamp(b) - this.obtenerTimestamp(a));
    this.listaBase.set(filtradas);
  }

  private obtenerTimestamp(item: any): number {
    const raw = item?.fecha_creacion || item?.fecha || item?.created_at || '';
    const parsed = raw ? Date.parse(String(raw)) : NaN;
    if (!Number.isNaN(parsed)) return parsed;
    const id = Number(item?.id);
    return Number.isFinite(id) ? id : 0;
  }

  private extraerAnio(item: any): string {
    const raw = String(item?.fecha_creacion || item?.fecha || item?.created_at || '');
    const match = raw.match(/\b(20\d{2})\b/);
    return match ? match[1] : '';
  }

  obtenerImagenPrincipal(item: any): string {
    const raw =
      (Array.isArray(item?.imagenes) && item.imagenes[0]?.imagen) ||
      item?.imagen ||
      item?.imagen_url ||
      item?.url ||
      '';
    if (!raw) return 'assets/Img/PRIMERA.jpg';
    if (/^(https?:|data:|blob:|assets\/)/i.test(raw)) return raw;
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const base = isLocal ? 'http://127.0.0.1:8000' : 'https://colegiolavictoria.pythonanywhere.com';
    return `${base}${raw.startsWith('/') ? raw : '/' + raw}`;
  }

  onImgFallback(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img) img.src = 'assets/Img/PRIMERA.jpg';
  }
}