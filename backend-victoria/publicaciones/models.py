from io import BytesIO
import os
import re
from urllib.parse import parse_qs, unquote, urlparse

from django.core.files.base import ContentFile
from django.db import models
from PIL import Image, ImageOps

try:
    import requests
except ImportError:  # pragma: no cover
    requests = None

_FB_SHARE_RE = re.compile(
    r"^https?://(www\.|m\.)?(facebook\.com/share/[vr]/|fb\.watch/)",
    re.I,
)

_FB_EMBEDDABLE_RE = re.compile(
    r"^https?://(www\.|m\.)?facebook\.com/(watch/?\?v=\d+|[^/]+/videos/\d+)",
    re.I,
)


def _extraer_url_fb_desde_redirect(url: str) -> str:
    if not url:
        return ""
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    for key in ("u", "href", "next"):
        if key in qs and qs[key]:
            candidato = unquote(qs[key][0])
            if "facebook.com" in candidato:
                return candidato
    return url


def _resolver_url_facebook_canonica(url: str, timeout: float = 8.0) -> str:
    url = (url or "").strip()
    if not url or requests is None:
        return ""

    if _FB_EMBEDDABLE_RE.match(url):
        return url

    if not _FB_SHARE_RE.match(url):
        return ""

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        )
    }

    try:
        resp = requests.get(url, headers=headers, allow_redirects=True, timeout=timeout)
        final_url = _extraer_url_fb_desde_redirect(resp.url or url)
        if "/share/v/" in final_url or "/share/r/" in final_url or "login" in final_url:
            return ""
        return final_url if _FB_EMBEDDABLE_RE.match(final_url) else ""
    except Exception:
        return ""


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
    url_canonica = models.URLField(
        max_length=500,
        blank=True,
        default='',
        verbose_name="URL canónica resuelta (opcional)",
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

    def save(self, *args, **kwargs):
        origen = (self.url_original or '').strip()
        canonica_actual = (self.url_canonica or '').strip()
        es_fb = (
            self.plataforma == 'facebook'
            or 'facebook.com' in origen.lower()
            or 'fb.watch' in origen.lower()
        )

        if es_fb:
            url_previa_orig = ''
            url_previa_canon = ''
            if self.pk:
                prev = (
                    VideoRedSocial.objects.filter(pk=self.pk)
                    .values_list('url_original', 'url_canonica')
                    .first()
                )
                if prev:
                    url_previa_orig = (prev[0] or '').strip()
                    url_previa_canon = (prev[1] or '').strip()

            cambio_origen = url_previa_orig != origen
            cambio_canon = canonica_actual != url_previa_canon

            if cambio_origen or not canonica_actual:
                resuelta = _resolver_url_facebook_canonica(origen)
                if resuelta:
                    self.url_canonica = resuelta
                elif cambio_origen:
                    self.url_canonica = ''
                elif not cambio_canon:
                    self.url_canonica = url_previa_canon
                else:
                    self.url_canonica = (
                        canonica_actual if _FB_EMBEDDABLE_RE.match(canonica_actual) else ''
                    )
            elif not _FB_EMBEDDABLE_RE.match(canonica_actual):
                self.url_canonica = ''
        else:
            self.url_canonica = ''

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.titulo} ({self.get_plataforma_display()})"


class DocumentoInstitucional(models.Model):
    CLAVE_CHOICES = [
        ('manual', 'Manual de Convivencia'),
        ('pei', 'Proyecto Educativo Institucional (PEI)'),
        ('siee', 'Sistema Institucional de Evaluación (SIEE)'),
        ('pmi', 'Plan de Mejoramiento Institucional (PMI)'),
    ]

    clave = models.CharField(
        max_length=32,
        choices=CLAVE_CHOICES,
        unique=True,
        verbose_name="Identificador del documento",
    )
    titulo = models.CharField(
        max_length=180,
        verbose_name="Título",
    )
    descripcion = models.TextField(
        blank=True,
        default='',
        verbose_name="Descripción",
    )
    url = models.URLField(
        max_length=500,
        blank=True,
        default='',
        verbose_name="Enlace del documento",
    )
    actualizado_en = models.DateTimeField(
        auto_now=True,
        verbose_name="Última actualización",
    )

    class Meta:
        verbose_name = "Documento Institucional"
        verbose_name_plural = "Documentos Institucionales"
        ordering = ['id']

    def __str__(self):
        return f"{self.get_clave_display()} — {self.titulo}"