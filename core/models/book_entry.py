from django.db import models as django_models


class BookEntry(django_models.Model):
    book = django_models.ForeignKey(
        "core.Book",
        on_delete=django_models.CASCADE,
        related_name="entries",
    )
    memory = django_models.ForeignKey(
        "core.Memory",
        on_delete=django_models.CASCADE,
        related_name="book_entries",
    )
    photo = django_models.ForeignKey(
        "core.Photo",
        on_delete=django_models.CASCADE,
        related_name="book_entries",
    )
    position = django_models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "id"]
        db_table = "book_entries"
        constraints = [
            django_models.UniqueConstraint(
                fields=["book", "photo"],
                name="unique_photo_per_book",
            )
        ]

    def __str__(self):
        return f"Book {self.book_id}: photo {self.photo_id} in memory {self.memory_id}"