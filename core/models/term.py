from django.conf import settings
from django.db import models as django_models


class Term(django_models.Model):
    word = django_models.CharField(max_length=100, unique=True)
    meaning = django_models.TextField()
    origin_story = django_models.TextField(blank=True)
    first_said_by = django_models.ForeignKey(
        "core.Person",
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="terms_started",
    )
    photos = django_models.ManyToManyField(
        "core.Photo",
        blank=True,
        related_name="terms",
    )
    created_by = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="terms",
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["word"]
        db_table = "terms"

    def __str__(self):
        return self.word