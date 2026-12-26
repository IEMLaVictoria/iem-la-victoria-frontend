from io import BytesIO
import os

from django.core.files.base import ContentFile
from django.db import models
from PIL import Image, ImageOps


def _normalizar_foto_talento(campo_imagen, max_lado=900):
    """
    Corrige orientación EXIF y escala proporcionalmente la fotografía sin recortar
    ni alterar el encuadre original (conserva rostro, cuello y corbata).
    """
    if not campo_imagen:
        return None

    campo_imagen.seek(0)
    with Image.open(campo_imagen) as img:
        img = ImageOps.exif_transpose(img)

        if img.mode in ("RGBA", "LA", "P"):
            fondo = Image.new("RGB", img.size, (255, 255, 255))
            if img.mode == "P":
                img = img.convert("RGBA")
            alpha = img.split()[-1] if "A" in img.getbands() else None
            fondo.paste(img, mask=alpha)
            img = fondo
        else:
            img = img.convert("RGB")

        img.thumbnail((max_lado, max_lado), Image.Resampling.LANCZOS)

        buffer = BytesIO()
        img.save(buffer, format="JPEG", quality=88, optimize=True)
        buffer.seek(0)

        nombre_base = os.path.splitext(os.path.basename(campo_imagen.name))[0]
        if nombre_base.endswith("_263x220"):
            nombre_base = nombre_base[: -len("_263x220")]

        return f"{nombre_base}.jpg", ContentFile(buffer.getvalue())


class Publicacion(models.Model):
    tipo = models.IntegerField(
        help_text="1: Noticia, 2: Comunicado, 3: Convocatoria, 4: Celebración"
    )
    titulo = models.CharField(max_length=255)
    descripcion = models.TextField()
    contenido = models.TextField(blank=True, null=True)
    imagen = models.ImageField(
        upload_to='imagenes/',
        null=True,
        blank=True,
    )  # Campo original opcional
    mostrar_en_inicio_anuncio = models.BooleanField(
        default=False,
        verbose_name="Mostrar en la página de inicio como anuncio",
    )
    orden_anuncio = models.PositiveSmallIntegerField(
        default=0,
        verbose_name="Orden del anuncio en inicio",
    )
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-fecha_creacion', '-id']

    def __str__(self):
        return self.titulo


class ImagenPublicacion(models.Model):
    publicacion = models.ForeignKey(
        Publicacion,
        related_name='imagenes',
        on_delete=models.CASCADE,
    )
    imagen = models.ImageField(upload_to='publicaciones_galeria/')
    orden = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['orden', 'id']  # Entrega siempre la portada (orden 0) primero

    def __str__(self):
        return f"Imagen (Orden {self.orden}) de {self.publicacion.titulo}"


class CarruselPrincipal(models.Model):
    titulo = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        verbose_name="Título o Texto flotante",
    )
    subtitulo = models.TextField(
        blank=True,
        null=True,
        verbose_name="Descripción opcional",
    )
    imagen = models.ImageField(
        upload_to='carrusel/',
        verbose_name="Imagen Panorámica",
    )
    orden = models.PositiveIntegerField(
        default=0,
        verbose_name="Orden de aparición",
    )
    activo = models.BooleanField(
        default=True,
        verbose_name="¿Mostrar en la página?",
    )

    class Meta:
        verbose_name = "Imagen de Carrusel Principal"
        verbose_name_plural = "Imágenes del Carrusel Principal"
        ordering = ['orden', 'id']

    def __str__(self):
        return self.titulo or f"Slide #{self.id}"


class Instalacion(models.Model):
    titulo = models.CharField(
        max_length=150,
        blank=True,
        default='',
        verbose_name="Título sobre la imagen",
    )
    imagen = models.ImageField(
        upload_to='instalaciones/',
        verbose_name="Fotografía de Instalación",
    )
    orden = models.PositiveIntegerField(
        default=0,
        verbose_name="Orden de aparición",
    )
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Instalación"
        verbose_name_plural = "Instalaciones"
        ordering = ['orden', 'id']

    def __str__(self):
        return self.titulo or f"Instalación #{self.id}"


class TalentoHumano(models.Model):
    GENERO_AVATAR_CHOICES = [
        ('mujer', 'Mujer'),
        ('hombre', 'Hombre'),
    ]

    nombre = models.CharField(
        max_length=180,
        verbose_name="Nombre completo",
    )
    cargo = models.CharField(
        max_length=180,
        verbose_name="Cargo o área",
    )
    descripcion = models.TextField(
        blank=True,
        default='',
        verbose_name="Descripción o formación",
    )
    enlace = models.URLField(
        blank=True,
        default='',
        verbose_name="Enlace o perfil (opcional)",
    )
    foto = models.ImageField(
        upload_to='talento_humano/',
        blank=True,
        null=True,
        verbose_name="Fotografía",
    )
    genero_avatar = models.CharField(
        max_length=10,
        choices=GENERO_AVATAR_CHOICES,
        blank=True,
        default='',
        verbose_name="Sexo (si no hay foto)",
    )
    orden = models.PositiveIntegerField(
        default=0,
        verbose_name="Orden de aparición",
    )
    activo = models.BooleanField(
        default=True,
        verbose_name="¿Mostrar en la página?",
    )
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Integrante de Talento Humano"
        verbose_name_plural = "Talento Humano"
        ordering = ['orden', 'nombre', 'id']

    def save(self, *args, **kwargs):
        debe_procesar = False
        if self.foto and getattr(self.foto, '_file', None) is not None:
            if not self.pk:
                debe_procesar = True
            else:
                anterior = (
                    TalentoHumano.objects.filter(pk=self.pk)
                    .values_list('foto', flat=True)
                    .first()
                )
                if anterior != self.foto.name:
                    debe_procesar = True

        if debe_procesar:
            try:
                resultado = _normalizar_foto_talento(self.foto, max_lado=900)
                if resultado:
                    nombre_archivo, contenido = resultado
                    self.foto.save(nombre_archivo, contenido, save=False)
            except Exception:
                # Si el archivo no es una imagen válida para Pillow, se guarda sin romper el flujo
                pass

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.nombre} — {self.cargo}"


class VideoRedSocial(models.Model):
    PLATAFORMA_CHOICES = [
        ('tiktok', 'TikTok'),
        ('instagram', 'Instagram'),
        ('facebook', 'Facebook'),
        ('youtube', 'YouTube'),
    ]

    titulo = models.CharField(
        max_length=180,
        verbose_name="Título del video",
    )
    descripcion = models.TextField(
        blank=True,
        default='',
        verbose_name="Descripción corta",
    )
    fecha = models.CharField(
        max_length=80,
        blank=True,
        default='',
        verbose_name="Fecha o etiqueta",
    )
    plataforma = models.CharField(
        max_length=20,
        choices=PLATAFORMA_CHOICES,
        default='youtube',
        verbose_name="Plataforma",
    )
    url_original = models.URLField(
        verbose_name="Enlace original del video",
    )
    miniatura = models.ImageField(
        upload_to='videos_redes/',
        blank=True,
        null=True,
        verbose_name="Miniatura (opcional)",
    )
    orden = models.PositiveIntegerField(
        default=0,
        verbose_name="Orden de aparición",
    )
    activo = models.BooleanField(
        default=True,
        verbose_name="¿Mostrar en inicio?",
    )
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Video de Red Social"
        verbose_name_plural = "Videos de Redes Sociales"
        ordering = ['orden', '-fecha_creacion', '-id']

    def __str__(self):
        return f"{self.titulo} ({self.get_plataforma_display()})"