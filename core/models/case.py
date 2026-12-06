from django.conf import settings
from django.db import models as django_models


class Case(django_models.Model):
    class Status(django_models.TextChoices):
        OPEN = "open", "Open"
        CLOSED = "closed", "Closed"

    class Verdict(django_models.TextChoices):
        GUILTY = "guilty", "Guilty"
        INNOCENT = "innocent", "Innocent"

    title = django_models.CharField(max_length=200)
    description = django_models.TextField(blank=True)
    accused = django_models.ForeignKey(
        "core.Person",
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="cases_against",
    )
    photo = django_models.ForeignKey(
        "core.Photo",
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="cases",
    )
    filed_by = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.SET_NULL,
        null=True,
        blank=True,
        related_name="cases_filed",
    )
    status = django_models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.OPEN,
    )
    verdict = django_models.CharField(
        max_length=10,
        choices=Verdict.choices,
        blank=True,
    )
    sentence = django_models.TextField(blank=True)
    voting_ends_at = django_models.DateTimeField(null=True, blank=True)
    created_at = django_models.DateTimeField(auto_now_add=True)
    closed_at = django_models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "cases"

    def __str__(self):
        return self.title