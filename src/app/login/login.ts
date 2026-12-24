import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

interface CaptchaChar {
  valor: string;
  rotacion: string;
  color: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class Login implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  usuario = '';
  password = '';
  errorMensaje = '';
  mostrarPassword = false;

  captchaCodigo = '';
  captchaChars: CaptchaChar[] = [];
  captchaIngresado = '';

  intentosFallidosCaptcha = 0;
  cantidadBloqueos = 0;
  bloqueado = false;
  segundosRestantes = 0;

  private timerId: ReturnType<typeof setInterval> | null = null;
  private volverTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly caracteresCaptcha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  private readonly coloresCaptcha = ['#0b2a59', '#1b6b38', '#12448c', '#2a8a4b'];

  get proximoBloqueoSegundos(): number {
    return (this.cantidadBloqueos + 1) * 5;
  }

  ngOnInit(): void {
    this.generarCaptcha();
  }

  ngOnDestroy(): void {
    this.limpiarTimer();
    if (this.volverTimeoutId !== null) {
      clearTimeout(this.volverTimeoutId);
      this.volverTimeoutId = null;
    }
  }

  // Alterna la visibilidad de la contraseña (ojito)
  toggleMostrarPassword(): void {
    this.mostrarPassword = !this.mostrarPassword;
  }

  generarCaptcha(): void {
    const longitud = 5;
    let codigo = '';
    const chars: CaptchaChar[] = [];

    for (let i = 0; i < longitud; i++) {
      const idx = Math.floor(Math.random() * this.caracteresCaptcha.length);
      const valor = this.caracteresCaptcha[idx];
      const angulo = Math.floor(Math.random() * 25) - 12;
      const color = this.coloresCaptcha[i % this.coloresCaptcha.length];

      codigo += valor;
      chars.push({
        valor,
        rotacion: `rotate(${angulo}deg)`,
        color,
      });
    }

    this.captchaCodigo = codigo;
    this.captchaChars = chars;
    this.captchaIngresado = '';
    this.cdr.markForCheck();
  }

  // Valida captcha y credenciales institucionales y redirige al panel admin
  iniciarSesion(event: Event): void {
    event.preventDefault();
    this.errorMensaje = '';

    if (this.bloqueado) {
      this.errorMensaje = `⏳ Debe esperar ${this.segundosRestantes} segundos antes de intentar de nuevo.`;
      this.cdr.markForCheck();
      return;
    }

    const captchaIngresadoLimpio = this.captchaIngresado.trim().toUpperCase();
    if (!captchaIngresadoLimpio) {
      this.errorMensaje = '⚠️ Por favor digite el código captcha antes de continuar.';
      this.cdr.markForCheck();
      return;
    }

    const captchaValido = captchaIngresadoLimpio === this.captchaCodigo.toUpperCase();

    if (!captchaValido) {
      this.intentosFallidosCaptcha++;
      this.generarCaptcha();

      if (this.intentosFallidosCaptcha >= 3) {
        this.activarBloqueoProgresivo();
        this.errorMensaje = `❌ Captcha incorrecto 3 veces seguidas. Espere ${this.segundosRestantes} segundos.`;
      } else {
        const restantes = 3 - this.intentosFallidosCaptcha;
        this.errorMensaje = `❌ Captcha incorrecto. Le quedan ${restantes} intento(s) antes del bloqueo.`;
      }
      this.cdr.markForCheck();
      return;
    }

    const usuarioCorrecto = 'IEMLAVICTORIA2027';
    const passwordCorrecta = 'Lavictoria2027@';

    if (this.usuario.trim() === usuarioCorrecto && this.password === passwordCorrecta) {
      this.intentosFallidosCaptcha = 0;
      this.cantidadBloqueos = 0;
      this.limpiarTimer();
      this.bloqueado = false;
      this.segundosRestantes = 0;
      this.errorMensaje = '';
      this.router.navigate(['/admin']);
    } else {
      this.generarCaptcha();
      this.errorMensaje = '❌ Usuario o contraseña incorrectos. Por favor verifique sus datos.';
      this.cdr.markForCheck();
    }
  }

  // Cierra la pestaña actual del navegador y vuelve al inicio como respaldo
  volverSitioPrincipal(event: Event): void {
    event.preventDefault();
    if (this.volverTimeoutId !== null) {
      clearTimeout(this.volverTimeoutId);
      this.volverTimeoutId = null;
    }

    window.close();

    // Respaldo en caso de que el navegador bloquee window.close()
    this.volverTimeoutId = setTimeout(() => {
      void this.router.navigate(['/']);
    }, 100);
  }

  private activarBloqueoProgresivo(): void {
    this.cantidadBloqueos++;
    this.segundosRestantes = this.cantidadBloqueos * 5; // 5, 10, 15, 20...
    this.intentosFallidosCaptcha = 0;
    this.bloqueado = true;

    this.limpiarTimer();
    this.timerId = setInterval(() => {
      this.segundosRestantes--;
      if (this.segundosRestantes <= 0) {
        this.bloqueado = false;
        this.segundosRestantes = 0;
        this.errorMensaje = '';
        this.limpiarTimer();
        this.generarCaptcha();
      }
      this.cdr.markForCheck();
    }, 1000);
  }

  private limpiarTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}