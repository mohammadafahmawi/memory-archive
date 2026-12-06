from django.conf import settings
from django.db import models as django_models


class Photo(django_models.Model):
    class MediaType(django_models.TextChoices):
        IMAGE = "image", "Image"
        VIDEO = "video", "Video"

    media_type = django_models.CharField(
        max_length=10,
        choices=MediaType.choices,
        default=MediaType.IMAGE,
    )
    image = django_models.ImageField(
        upload_to="photos/%Y/%m/", null=True, blank=True
    )
    video = django_models.FileField(
        upload_to="videos/%Y/%m/", null=True, blank=True
    )
    thumbnail = django_models.ImageField(
        upload_to="thumbnails/%Y/%m/", null=True, blank=True
    )
    caption = django_models.TextField(blank=True)
    taken_at = django_models.DateTimeField(null=True, blank=True)
    latitude = django_models.FloatField(null=True, blank=True)
    longitude = django_models.FloatField(null=True, blank=True)
    album = django_models.ForeignKey(
        "core.Album",
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="photos",
    )
    people = django_models.ManyToManyField(
        "core.Person",
        blank=True,
        related_name="photos",
    )
    uploaded_by = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="uploaded_photos",
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = [
            django_models.F("taken_at").desc(nulls_last=True),
            "-created_at",
        ]
        db_table = "photos"

    def __str__(self):
        return f"{self.media_type} {self.pk}"