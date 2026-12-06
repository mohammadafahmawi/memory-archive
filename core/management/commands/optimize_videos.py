import os

from django.core.management.base import BaseCommand

from core.models import Photo
from core.services.video_processing import OPTIMIZED_SUFFIX, optimize_video


class Command(BaseCommand):
    help = "تحويل الفيديوهات لنسخة أخف (720p) مع صورة مصغّرة، ليفتح الموقع أسرع."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=0,
            help="عدد الفيديوهات للمعالجة (للتجربة). 0 = الكل.",
        )

    def handle(self, *args, **options):
        videos = list(
            Photo.objects.filter(media_type=Photo.MediaType.VIDEO)
            .exclude(video="")
            .exclude(video__endswith=OPTIMIZED_SUFFIX)
            .order_by("id")
        )
        if options["limit"] > 0:
            videos = videos[: options["limit"]]

        total = len(videos)
        self.stdout.write(f"عدد الفيديوهات للمعالجة: {total}")

        done = 0
        failed = 0
        saved_bytes = 0

        for index, photo in enumerate(videos, start=1):
            label = f"[{index}/{total}] فيديو رقم {photo.id}"
            try:
                before = os.path.getsize(photo.video.path)
                if optimize_video(photo):
                    after = os.path.getsize(photo.video.path)
                    saved_bytes += max(before - after, 0)
                    done += 1
                    self.stdout.write(
                        f"{label}: تم ({before // 1024} KB -> {after // 1024} KB)"
                    )
                else:
                    self.stdout.write(f"{label}: تم تخطيه")
            except Exception as error:
                failed += 1
                self.stdout.write(self.style.ERROR(f"{label}: فشل ({error})"))

        self.stdout.write(
            self.style.SUCCESS(
                f"انتهى. نجح: {done}، فشل: {failed}، "
                f"التوفير: {saved_bytes // (1024 * 1024)} MB"
            )
        )