import { Routes } from '@angular/router';
import { Inicio } from './inicio/inicio';

export const routes: Routes = [
  { path: '', component: Inicio, title: 'Inicio | I.E.M. La Victoria' },

  // Archivo ordenado de publicaciones y videos (src/app/orden/)
  {
    path: 'noticias',
    title: 'Últimas Noticias | I.E.M. La Victoria',
    loadComponent: () => import('./orden/noticias/noticias').then((m) => m.Noticias),
  },
  {
    path: 'comunicados',
    title: 'Comunicados Oficiales | I.E.M. La Victoria',
    loadComponent: () => import('./orden/comunicados/comunicados').then((m) => m.Comunicados),
  },
  {
    path: 'convocatorias',
    title: 'Convocatorias e Invitaciones | I.E.M. La Victoria',
    loadComponent: () =>
      import('./orden/convocatorias/convocatorias').then((m) => m.Convocatorias),
  },
  {
    path: 'celebraciones',
    title: 'Celebraciones y Conmemoraciones | I.E.M. La Victoria',
    loadComponent: () =>
      import('./orden/celebraciones/celebraciones').then((m) => m.Celebraciones),
  },
  {
    path: 'videos',
    title: 'Videos y Momentos Destacados | I.E.M. La Victoria',
    loadComponent: () => import('./orden/videos/videos').then((m) => m.Videos),
  },

  // Institución
  { path: 'nuestra-institucion', redirectTo: 'institucion/identidad', pathMatch: 'full' },
  { path: 'institucion', redirectTo: 'institucion/identidad', pathMatch: 'full' },
  { path: 'institucion/organigrama', redirectTo: 'institucion/gobierno-escolar', pathMatch: 'full' },
  {
    path: 'institucion/:seccion',
    loadComponent: () => import('./institucion/institucion').then((m) => m.Institucion),
  },

  // Gestión y transparencia
  { path: 'gestion-transparencia', redirectTo: 'gestion/transparencia', pathMatch: 'full' },
  { path: 'gestion', redirectTo: 'gestion/transparencia', pathMatch: 'full' },
  {
    path: 'gestion/:seccion',
    loadComponent: () => import('./gestion/gestion').then((m) => m.Gestion),
  },

  // Proyectos institucionales (generados con ng generate component)
  { path: 'proyectos', redirectTo: 'gestion/gestiones', pathMatch: 'full' },
  {
    path: 'proyectos/prae',
    loadComponent: () =>
      import('./proyectos/proyecto-prae/proyecto-prae').then((m) => m.ProyectoPrae),
  },
  {
    path: 'proyectos/tiempo-libre',
    loadComponent: () =>
      import('./proyectos/proyecto-tiempo-libre/proyecto-tiempo-libre').then(
        (m) => m.ProyectoTiempoLibre,
      ),
  },
  {
    path: 'proyectos/pescc',
    loadComponent: () =>
      import('./proyectos/proyecto-pescc/proyecto-pescc').then((m) => m.ProyectoPescc),
  },
  {
    path: 'proyectos/derechos-humanos',
    loadComponent: () =>
      import('./proyectos/proyecto-derechos-humanos/proyecto-derechos-humanos').then(
        (m) => m.ProyectoDerechosHumanos,
      ),
  },
  {
    path: 'proyectos/pegr',
    loadComponent: () =>
      import('./proyectos/proyecto-pegr/proyecto-pegr').then((m) => m.ProyectoPegr),
  },
  {
    path: 'proyectos/ppp-fresas',
    loadComponent: () =>
      import('./proyectos/proyecto-ppp-fresas/proyecto-ppp-fresas').then(
        (m) => m.ProyectoPppFresas,
      ),
  },
  {
    path: 'proyectos/pesv',
    loadComponent: () =>
      import('./proyectos/proyecto-pesv/proyecto-pesv').then((m) => m.ProyectoPesv),
  },
  {
    path: 'proyectos/pileo',
    loadComponent: () =>
      import('./proyectos/proyecto-pileo/proyecto-pileo').then((m) => m.ProyectoPileo),
  },
  {
    path: 'proyectos/tic',
    loadComponent: () =>
      import('./proyectos/proyecto-tic/proyecto-tic').then((m) => m.ProyectoTic),
  },

  // Oferta académica
  { path: 'oferta-academica', redirectTo: 'academica/programas', pathMatch: 'full' },
  { path: 'academica', redirectTo: 'academica/programas', pathMatch: 'full' },
  {
    path: 'academica/:seccion',
    loadComponent: () => import('./academica/academica').then((m) => m.Academica),
  },

  // Comunidad y bienestar
  { path: 'comunidad-bienestar', redirectTo: 'comunidad/bienestar', pathMatch: 'full' },
  { path: 'comunidad', redirectTo: 'comunidad/bienestar', pathMatch: 'full' },
  {
    path: 'comunidad/:seccion',
    loadComponent: () => import('./comunidad/comunidad').then((m) => m.Comunidad),
  },

  // Trámites y servicios
  { path: 'tramites-servicios', redirectTo: 'tramites/matriculas', pathMatch: 'full' },
  { path: 'tramites', redirectTo: 'tramites/matriculas', pathMatch: 'full' },
  {
    path: 'tramites/:seccion',
    loadComponent: () => import('./tramites/tramites').then((m) => m.Tramites),
  },

  // Administración y publicaciones
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin').then((m) => m.Admin),
  },
  {
    path: 'detalle/:id',
    loadComponent: () =>
      import('./detalle-publicacion/detalle-publicacion').then((m) => m.DetallePublicacion),
  },
  {
    path: 'publicaciones/:id',
    loadComponent: () =>
      import('./detalle-publicacion/detalle-publicacion').then((m) => m.DetallePublicacion),
  },
  {
    path: 'publicacion/:id',
    loadComponent: () =>
      import('./detalle-publicacion/detalle-publicacion').then((m) => m.DetallePublicacion),
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
  },

  // Fallback
  { path: '**', redirectTo: '' },
];