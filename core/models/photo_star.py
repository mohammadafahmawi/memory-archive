from django.conf import settings
from django.db import models as django_models


class PhotoStar(django_models.Model):
    photo = django_models.ForeignKey(
        "core.Photo",
        on_delete=django_models.CASCADE,
        related_name="stars",
    )
    user = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.CASCADE,
        related_name="photo_stars",
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "photo_stars"
        constraints = [
            django_models.UniqueConstraint(
                fields=["photo", "user"],
                name="unique_star_per_user_photo",
            )
        ]

    def __str__(self):
        return f"{self.user_id} starred photo {self.photo_id}"