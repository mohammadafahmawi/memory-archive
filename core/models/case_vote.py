from django.conf import settings
from django.db import models as django_models

from .case import Case


class CaseVote(django_models.Model):
    case = django_models.ForeignKey(
        "core.Case",
        on_delete=django_models.CASCADE,
        related_name="votes",
    )
    voter = django_models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=django_models.CASCADE,
        related_name="case_votes",
    )
    choice = django_models.CharField(
        max_length=10,
        choices=Case.Verdict.choices,
    )
    created_at = django_models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        db_table = "case_votes"
        constraints = [
            django_models.UniqueConstraint(
                fields=["case", "voter"],
                name="unique_vote_per_case",
            )
        ]

    def __str__(self):
        return f"{self.voter_id} voted {self.choice} on case {self.case_id}"