from collections import defaultdict

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from core.models import Album, Book, BookEntry, Memory, Photo

SUBTITLE_FALLBACK = "ذكريات الشلة"


def photo_moment(photo):
    """وقت الصورة المحلي: تاريخ التصوير، وإن لم يوجد تاريخ الرفع."""
    return timezone.localtime(photo.taken_at or photo.created_at)


def pick_evenly(items, count):
    """نختار count عنصراً موزعة بالتساوي على القائمة."""
    if len(items) <= count:
        return list(items)
    step = len(items) / count
    return [items[int(i * step)] for i in range(count)]


class Command(BaseCommand):
    help = "Build one book per album: chapters by week, best photos in each."

    def add_arguments(self, parser):
        parser.add_argument("--album", type=int, help="Build only this album id.")
        parser.add_argument(
            "--per-chapter", type=int, default=8, help="Photos per chapter."
        )
        parser.add_argument(
            "--user", type=str, help="Username that owns the books (default: first superuser)."
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Delete the existing book of the album (and its chapters) and rebuild.",
        )

    def handle(self, *args, **options):
        User = get_user_model()
        if options["user"]:
            owner = User.objects.filter(username=options["user"]).first()
        else:
            owner = User.objects.filter(is_superuser=True).order_by("id").first()
        if owner is None:
            raise CommandError("No owner user found. Use --user USERNAME.")

        albums = Album.objects.all()
        if options["album"]:
            albums = albums.filter(pk=options["album"])
        albums = albums.order_by("event_date", "id")

        built = 0
        for album in albums:
            title = album.name.strip()
            existing = Book.objects.filter(title=title, created_by=owner)

            if existing.exists():
                if not options["force"]:
                    self.stdout.write(
                        f"Album {album.id}: book already exists, skipped (use --force)."
                    )
                    continue
                for book in existing:
                    old_memories = list(
                        Memory.objects.filter(book_entries__book=book).distinct()
                    )
                    book.delete()
                    for memory in old_memories:
                        memory.delete()

            if self._build_book(album, title, owner, options["per_chapter"]):
                built += 1

        self.stdout.write(self.style.SUCCESS(f"Done. Books built: {built}"))

    @transaction.atomic
    def _build_book(self, album, title, owner, per_chapter):
        photos = list(
            Photo.objects.filter(album=album).order_by("taken_at", "created_at", "id")
        )
        images = [p for p in photos if p.media_type == Photo.MediaType.IMAGE]
        if not images:
            self.stdout.write(f"Album {album.id}: no photos, skipped.")
            return False

        buckets = defaultdict(list)
        for photo in photos:
            day = photo_moment(photo).day
            buckets[(day - 1) // 7].append(photo)

        book = Book.objects.create(
            title=title,
            subtitle=(album.description.strip() or SUBTITLE_FALLBACK)[:200],
            created_by=owner,
        )

        chosen_all = []
        first_chapter = True
        for key in sorted(buckets):
            bucket = buckets[key]
            bucket_images = [p for p in bucket if p.media_type == Photo.MediaType.IMAGE]
            if not bucket_images:
                continue

            moments = [photo_moment(p) for p in bucket]
            first_day, last_day = min(moments), max(moments)
            chapter_title = f"{title} ({first_day.day} - {last_day.day})"

            memory = Memory.objects.create(
                title=chapter_title[:200],
                story=album.description.strip() if first_chapter else "",
                start_date=first_day.date(),
                end_date=last_day.date(),
                created_by=owner,
            )
            memory.photos.set(bucket)
            first_chapter = False

            for position, photo in enumerate(pick_evenly(bucket_images, per_chapter)):
                BookEntry.objects.create(
                    book=book, memory=memory, photo=photo, position=position
                )
                chosen_all.append(photo)

        if chosen_all:
            book.cover_photo = chosen_all[len(chosen_all) // 2]
            book.save(update_fields=["cover_photo"])

        self.stdout.write(
            f"Album {album.id}: book {book.id} built with {len(chosen_all)} photos."
        )
        return True