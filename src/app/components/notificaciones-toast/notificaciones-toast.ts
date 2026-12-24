import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { NotificacionService, NotificacionToast } from '../../services/notificacion.service';

@Component({
  selector: 'app-notificaciones-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notificaciones-toast.html',
  styleUrls: ['./notificaciones-toast.css']
})
export class NotificacionesToastComponent implements OnInit {
  notificaciones$!: Observable<NotificacionToast[]>;

  constructor(public notificacionService: NotificacionService) {}

  ngOnInit(): void {
    this.notificaciones$ = this.notificacionService.notificaciones$;
  }

  iconoPorTipo(tipo: NotificacionToast['tipo']): string {
    switch (tipo) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '!';
      default:
        return 'i';
    }
  }
}