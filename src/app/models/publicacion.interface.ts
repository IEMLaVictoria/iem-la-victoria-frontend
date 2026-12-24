export interface Publicacion {
  id?: number;
  titulo: string;
  descripcion: string;
  tipo: number; // 1: Noticia, 2: Comunicado, etc.
  imagen?: string;  // La URL de la foto que viene de PythonAnywhere
  fecha?: string;
}