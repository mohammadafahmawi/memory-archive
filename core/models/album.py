from django.db import models as django_models


class Album(django_models.Model):
    name = django_models.CharField(max_length=150)
    description = django_models.TextField(blank=True)
    event_date = django_models.DateField(null=True, blank=True)
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        db_table = "albums"

    def __str__(self):
        return self.name