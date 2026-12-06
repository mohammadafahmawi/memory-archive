from django.conf import settings
from django.db import models as django_models


class Person(django_models.Model):
    name = django_models.CharField(max_length=100)
    nickname = django_models.CharField(max_length=100, blank=True)
    avatar = django_models.ImageField(upload_to="people/", null=True, blank=True)
    secret_message = django_models.TextField(blank=True)
    user = django_models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="person",
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "people"

    def __str__(self):
        return self.name


class PersonPost(django_models.Model):
    """صور البروفايل المختارة لكل شخص (4 كحد أقصى)."""

    person = django_models.ForeignKey(
        "core.Person",
        on_delete=django_models.CASCADE,
        related_name="posts",
    )
    image = django_models.ImageField(upload_to="people/posts/")
    caption = django_models.CharField(max_length=200, blank=True)
    position = django_models.PositiveSmallIntegerField(default=0)
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position", "id"]
        db_table = "person_posts"

    def __str__(self):
        return f"{self.person_id} post {self.pk}"