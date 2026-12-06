from rest_framework import serializers
from core.models import Case


class CaseSerializer(serializers.ModelSerializer):
    guilty_votes = serializers.SerializerMethodField()
    innocent_votes = serializers.SerializerMethodField()

    class Meta:
        model = Case
        fields = [
            "id",
            "title",
            "description",
            "accused",
            "photo",
            "filed_by",
            "status",
            "verdict",
            "sentence",
            "guilty_votes",
            "innocent_votes",
            "voting_ends_at",
            "created_at",
            "closed_at",
        ]
        read_only_fields = [
            "id",
            "filed_by",
            "status",
            "verdict",
            "voting_ends_at",
            "created_at",
            "closed_at",
        ]

    def get_guilty_votes(self, obj):
        return obj.votes.filter(choice=Case.Verdict.GUILTY).count()

    def get_innocent_votes(self, obj):
        return obj.votes.filter(choice=Case.Verdict.INNOCENT).count()