from django.conf import settings
from django.db import models as django_models


class Comment(django_models.Model):
    photo = django_models.ForeignKey(
        "core.Photo",
        on_delete=django_models.CASCADE,
        related_name="comments",
    )
    author = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="comments",
    )
    text = django_models.TextField()
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        db_table = "comments"

    def __str__(self):
        return f"Comment {self.pk} on Photo {self.photo_id}"