import io
import os

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageOps

from core.models import Photo

MAX_SIDE = 480
QUALITY = 80


class Command(BaseCommand):
    help = "Create a small thumbnail for every photo that does not have one."

    def handle(self, *args, **options):
        photos = Photo.objects.filter(media_type=Photo.MediaType.IMAGE)
        done = skipped = failed = 0

        for photo in photos:
            if photo.thumbnail:
                skipped += 1
                continue
            if not photo.image or not os.path.exists(photo.image.path):
                failed += 1
                continue

            try:
                with Image.open(photo.image.path) as img:
                    img = ImageOps.exif_transpose(img)
                    img = img.convert("RGB")
                    img.thumbnail((MAX_SIDE, MAX_SIDE))
                    buffer = io.BytesIO()
                    img.save(buffer, format="JPEG", quality=QUALITY, optimize=True)

                stem = os.path.splitext(os.path.basename(photo.image.name))[0]
                photo.thumbnail.save(
                    f"{stem}_thumb.jpg", ContentFile(buffer.getvalue()), save=False
                )
                photo.save(update_fields=["thumbnail"])
                done += 1
            except Exception as error:  # noqa: BLE001
                failed += 1
                self.stdout.write(f"Photo {photo.id}: failed ({error})")

        self.stdout.write(
            self.style.SUCCESS(
                f"Done. Created: {done}, already had: {skipped}, failed: {failed}"
            )
        )