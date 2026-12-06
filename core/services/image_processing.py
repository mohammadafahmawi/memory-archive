import logging
import os
from datetime import datetime
from io import BytesIO

from django.core.files.base import ContentFile
from django.utils import timezone
from PIL import ExifTags, Image, ImageOps
from pillow_heif import register_heif_opener

from core.services.media_dates import date_from_filename

register_heif_opener()

logger = logging.getLogger(__name__)

THUMBNAIL_SIZE = (400, 400)


def _to_degrees(value, ref):
    degrees = float(value[0]) + float(value[1]) / 60 + float(value[2]) / 3600
    if ref in ("S", "W"):
        degrees = -degrees
    return degrees


def _parse_exif_date(value):
    if not value:
        return None
    if isinstance(value, bytes):
        value = value.decode(errors="ignore")
    try:
        naive = datetime.strptime(str(value).strip()[:19], "%Y:%m:%d %H:%M:%S")
    except ValueError:
        return None
    if naive.year < 1990:
        return None
    return timezone.make_aware(naive)


def _read_exif(img):
    taken_at = None
    latitude = None
    longitude = None
    exif = img.getexif()

    try:
        exif_ifd = exif.get_ifd(ExifTags.IFD.Exif)
        for tag in (ExifTags.Base.DateTimeOriginal, ExifTags.Base.DateTimeDigitized):
            taken_at = _parse_exif_date(exif_ifd.get(tag))
            if taken_at:
                break
    except Exception:
        logger.warning("Could not read the date from EXIF.")

    if taken_at is None:
        try:
            taken_at = _parse_exif_date(exif.get(ExifTags.Base.DateTime))
        except Exception:
            logger.warning("Could not read the base date from EXIF.")

    try:
        gps = exif.get_ifd(ExifTags.IFD.GPSInfo)
        if gps.get(2) and gps.get(4):
            latitude = _to_degrees(gps[2], gps.get(1))
            longitude = _to_degrees(gps[4], gps.get(3))
    except Exception:
        logger.warning("Could not read the GPS location from EXIF.")

    return taken_at, latitude, longitude


def _make_thumbnail(img):
    thumb = ImageOps.exif_transpose(img)
    thumb.thumbnail(THUMBNAIL_SIZE)
    if thumb.mode != "RGB":
        thumb = thumb.convert("RGB")
    buffer = BytesIO()
    thumb.save(buffer, format="JPEG", quality=85)
    return ContentFile(buffer.getvalue())


def _convert_heic_to_jpeg(photo):
    old_name = photo.image.name

    with photo.image.open("rb") as file:
        img = Image.open(file)
        if img.format != "HEIF":
            return

        exif = img.info.get("exif")
        if img.mode != "RGB":
            img = img.convert("RGB")

        save_args = {"format": "JPEG", "quality": 92}
        if exif:
            save_args["exif"] = exif
        buffer = BytesIO()
        img.save(buffer, **save_args)

    base_name = os.path.splitext(os.path.basename(old_name))[0]
    photo.image.save(f"{base_name}.jpg", ContentFile(buffer.getvalue()), save=False)
    photo.image.storage.delete(old_name)


def process_photo(photo):
    try:
        _convert_heic_to_jpeg(photo)

        with photo.image.open("rb") as file:
            img = Image.open(file)
            taken_at, latitude, longitude = _read_exif(img)
            thumb_file = _make_thumbnail(img)
    except Exception:
        logger.exception("Could not process photo %s", photo.pk)
        return photo

    if taken_at is None:
        taken_at = date_from_filename(photo.image.name)

    base_name = os.path.splitext(os.path.basename(photo.image.name))[0]
    photo.thumbnail.save(f"{base_name}_thumb.jpg", thumb_file, save=False)

    if photo.taken_at is None and taken_at:
        photo.taken_at = taken_at
    if photo.latitude is None and latitude is not None:
        photo.latitude = latitude
    if photo.longitude is None and longitude is not None:
        photo.longitude = longitude

    photo.save(update_fields=["image", "thumbnail", "taken_at", "latitude", "longitude"])
    return photo