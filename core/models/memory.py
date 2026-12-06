from django.conf import settings
from django.db import models as django_models


class Memory(django_models.Model):
    title = django_models.CharField(max_length=200)
    story = django_models.TextField(blank=True)
    start_date = django_models.DateField(null=True, blank=True)
    end_date = django_models.DateField(null=True, blank=True)
    photos = django_models.ManyToManyField(
        "core.Photo",
        blank=True,
        related_name="memories",
    )
    created_by = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="memories",
    )
    is_ai_generated = django_models.BooleanField(default=False)
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_date", "-created_at"]
        db_table = "memories"

    def __str__(self):
        return self.title