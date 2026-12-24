import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type TipoNotificacion = 'success' | 'error' | 'warning' | 'info';

export interface NotificacionToast {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  duracion: number;
}

@Injectable({
  providedIn: 'root'
})
export class NotificacionService {
  private readonly _notificaciones$ = new BehaviorSubject<NotificacionToast[]>([]);
  readonly notificaciones$ = this._notificaciones$.asObservable();
  private contadorId = 1;

  mostrar(
    mensaje: string,
    tipo: TipoNotificacion = 'info',
    titulo?: string,
    duracion: number = 4200
  ): void {
    const id = this.contadorId++;
    const tituloPorDefecto: Record<TipoNotificacion, string> = {
      success: '¡Listo!',
      error: 'Algo salió mal',
      warning: 'Atención',
      info: 'Información'
    };

    const nueva: NotificacionToast = {
      id,
      tipo,
      titulo: titulo || tituloPorDefecto[tipo],
      mensaje,
      duracion
    };

    const actuales = this._notificaciones$.getValue();
    this._notificaciones$.next([...actuales, nueva]);

    if (duracion > 0) {
      setTimeout(() => this.cerrar(id), duracion);
    }
  }

  exito(mensaje: string, titulo: string = 'Operación exitosa', duracion: number = 4000): void {
    this.mostrar(mensaje, 'success', titulo, duracion);
  }

  error(mensaje: string, titulo: string = 'Error', duracion: number = 5000): void {
    this.mostrar(mensaje, 'error', titulo, duracion);
  }

  aviso(mensaje: string, titulo: string = 'Aviso', duracion: number = 4500): void {
    this.mostrar(mensaje, 'warning', titulo, duracion);
  }

  info(mensaje: string, titulo: string = 'Aviso', duracion: number = 4000): void {
    this.mostrar(mensaje, 'info', titulo, duracion);
  }

  cerrar(id: number): void {
    const filtradas = this._notificaciones$.getValue().filter((n) => n.id !== id);
    this._notificaciones$.next(filtradas);
  }

  limpiarTodo(): void {
    this._notificaciones$.next([]);
  }
}