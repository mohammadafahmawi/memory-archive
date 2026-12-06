from django.conf import settings
from django.db import models as django_models


class Book(django_models.Model):
    title = django_models.CharField(max_length=200)
    subtitle = django_models.CharField(max_length=200, blank=True)
    cover_photo = django_models.ForeignKey(
        "core.Photo",
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="books_as_cover",
    )
    created_by = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="books",
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "books"

    def __str__(self):
        return self.title