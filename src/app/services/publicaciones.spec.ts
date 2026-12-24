import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './inicio.html',
  styleUrls: ['./inicio.css']
})
export class Inicio implements OnInit, OnDestroy {
  // --- CREDENCIALES ACCESO ADMIN ---
  credenciales = {
    usuario: '',
    password: ''
  };

  // --- CARRUSEL PRINCIPAL ---
  indice = 0;
  totalSlides = 5;
  progresoPrincipal = 0;
  private autoplayTimer: any;

  // --- CARRUSEL DE INSTALACIONES (LUGARES) ---
  indiceLugar = 0;
  totalLugares = 6;
  lugaresArray = [0, 1, 2, 3, 4, 5];
  private autoplayLugaresTimer: any;

  // --- LISTAS DINÁMICAS DESDE EL PANEL DE ADMIN ---
  noticias: any[] = [];
  comunicados: any[] = [];
  convocatorias: any[] = [];
  celebraciones: any[] = [];

  constructor(private cdr: ChangeDetectorRef, private router: Router) {}

  ngOnInit() {
    this.iniciarAutoplayPrincipal();
    this.iniciarAutoplayLugares();
    this.cargarDatosDesdeAdmin();
  }

  ngOnDestroy() {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
    }
    if (this.autoplayLugaresTimer) {
      clearInterval(this.autoplayLugaresTimer);
    }
  }

  // ==========================================
  // VALIDACIÓN DE CREDENCIALES ADMIN
  // ==========================================
  verificarCredenciales(event: Event) {
    event.preventDefault();

    const usuarioCorrecto = 'IEMLAVICTORIA2027';
    const passwordCorrecta = 'Lavictoria2027@';

    if (this.credenciales.usuario === usuarioCorrecto && this.credenciales.password === passwordCorrecta) {
      alert('¡Acceso concedido con éxito!');
      
      this.credenciales.usuario = '';
      this.credenciales.password = '';

      // Ocultar modal de Bootstrap al autenticar correctamente
      const modalElement = document.getElementById('adminModal');
      if (modalElement) {
        const bootstrapModal = (window as any).bootstrap?.Modal?.getInstance(modalElement) || new (window as any).bootstrap.Modal(modalElement);
        bootstrapModal.hide();
      }

      // Navegación al panel administrativo
      this.router.navigate(['/admin']);
    } else {
      alert('❌ Usuario o contraseña incorrectos. Por favor verifíqualos.');
    }
  }

  // Cargar publicaciones creadas o almacenadas en el panel de administración
  cargarDatosDesdeAdmin() {
    const todasLasPubs = JSON.parse(localStorage.getItem('publicaciones_iem') || '[]');
    
    // Filtramos por el tipo correspondiente (1: Noticias, 2: Comunicados, 3: Convocatorias, 4: Celebraciones)
    this.noticias = todasLasPubs.filter((p: any) => p.tipo === 1).slice(0, 3);
    this.comunicados = todasLasPubs.filter((p: any) => p.tipo === 2).slice(0, 3);
    this.convocatorias = todasLasPubs.filter((p: any) => p.tipo === 3).slice(0, 3);
    this.celebraciones = todasLasPubs.filter((p: any) => p.tipo === 4).slice(0, 3);
  }

  // ==========================================
  // LÓGICA CARRUSEL PRINCIPAL
  // ==========================================
  avanzarPrincipal(direccion: number) {
    this.indice += direccion;
    if (this.indice < 0) {
      this.indice = this.totalSlides - 1;
    } else if (this.indice >= this.totalSlides) {
      this.indice = 0;
    }
  }

  mover(direccion: number) {
    this.avanzarPrincipal(direccion);
    this.reiniciarAutoplayPrincipal();
  }

  iniciarAutoplayPrincipal() {
    this.autoplayTimer = setInterval(() => {
      this.progresoPrincipal += 1;
      
      if (this.progresoPrincipal >= 100) {
        this.progresoPrincipal = 0; 
        this.avanzarPrincipal(1);   
      }
      
      // Forzamos a Angular a actualizar la pantalla en cada intervalo
      this.cdr.detectChanges(); 
    }, 50); 
  }

  reiniciarAutoplayPrincipal() {
    if (this.autoplayTimer) {
      clearInterval(this.autoplayTimer);
    }
    this.progresoPrincipal = 0; 
    this.cdr.detectChanges(); // Actualizamos la pantalla al limpiar
    this.iniciarAutoplayPrincipal();
  }

  // ==========================================
  // LÓGICA CARRUSEL DE LUGARES
  // ==========================================
  avanzarLugar(direccion: number) {
    this.indiceLugar += direccion;
    if (this.indiceLugar < 0) {
      this.indiceLugar = this.totalLugares - 1;
    } else if (this.indiceLugar >= this.totalLugares) {
      this.indiceLugar = 0;
    }
  }

  moverLugar(direccion: number) {
    this.avanzarLugar(direccion);
    if (this.autoplayLugaresTimer) {
      clearInterval(this.autoplayLugaresTimer);
    }
    this.iniciarAutoplayLugares();
  }

  irALugar(index: number) {
    this.indiceLugar = index;
    if (this.autoplayLugaresTimer) {
      clearInterval(this.autoplayLugaresTimer);
    }
    this.iniciarAutoplayLugares();
  }

  iniciarAutoplayLugares() {
    this.autoplayLugaresTimer = setInterval(() => {
      this.avanzarLugar(1);
      // Forzamos actualización visual también en este carrusel
      this.cdr.detectChanges(); 
    }, 5000);
  }
}