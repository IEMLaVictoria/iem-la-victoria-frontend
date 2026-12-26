import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Publicacion } from '../models/publicacion.interface';

@Injectable({
  providedIn: 'root'
})
export class PublicacionesService {
  private readonly baseUrl =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://127.0.0.1:8000'
      : '';

  private readonly apiUrl = `${this.baseUrl}/api/publicaciones/`;
  private readonly carruselUrl = `${this.baseUrl}/api/carrusel/`;
  private readonly instalacionesUrl = `${this.baseUrl}/api/instalaciones/`;
  private readonly videosRedesUrl = `${this.baseUrl}/api/videos-redes/`;

  constructor(private http: HttpClient) {}

  // =========================================================
  // PUBLICACIONES
  // =========================================================
  obtenerPublicaciones(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  crearPublicacion(datos: FormData): Observable<Publicacion> {
    return this.http.post<Publicacion>(this.apiUrl, datos);
  }

  actualizarPublicacion(id: number, datos: FormData): Observable<Publicacion> {
    return this.http.put<Publicacion>(`${this.apiUrl}${id}/`, datos);
  }

  eliminarPublicacion(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}${id}/`);
  }

  // =========================================================
  // CARRUSEL PRINCIPAL
  // =========================================================
  obtenerCarruselPrincipal(): Observable<any> {
    return this.http.get<any>(this.carruselUrl);
  }

  crearCarrusel(datos: FormData): Observable<any> {
    return this.http.post<any>(this.carruselUrl, datos);
  }

  actualizarCarrusel(id: number, datos: any): Observable<any> {
    return this.http.patch<any>(`${this.carruselUrl}${id}/`, datos);
  }

  eliminarCarrusel(id: number): Observable<any> {
    return this.http.delete<any>(`${this.carruselUrl}${id}/`);
  }

  // =========================================================
  // INSTALACIONES ("CONOCE NUESTRAS INSTALACIONES")
  // =========================================================
  obtenerInstalaciones(): Observable<any> {
    return this.http.get<any>(this.instalacionesUrl);
  }

  crearInstalacion(datos: FormData): Observable<any> {
    return this.http.post<any>(this.instalacionesUrl, datos);
  }

  actualizarInstalacion(id: number, datos: any): Observable<any> {
    return this.http.patch<any>(`${this.instalacionesUrl}${id}/`, datos);
  }

  eliminarInstalacion(id: number): Observable<any> {
    return this.http.delete<any>(`${this.instalacionesUrl}${id}/`);
  }

  // =========================================================
  // VIDEOS DE INICIO / REDES
  // =========================================================
  obtenerVideosRedes(): Observable<any> {
    return this.http.get<any>(this.videosRedesUrl);
  }

  crearVideoRed(datos: any): Observable<any> {
    return this.http.post<any>(this.videosRedesUrl, datos);
  }

  actualizarVideoRed(id: number | string, datos: any): Observable<any> {
    return this.http.patch<any>(`${this.videosRedesUrl}${id}/`, datos);
  }

  eliminarVideoRed(id: number | string): Observable<any> {
    return this.http.delete<any>(`${this.videosRedesUrl}${id}/`);
  }
}