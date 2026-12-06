from rest_framework import serializers
from core.models import CaseVote


class CaseVoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = CaseVote
        fields = ["id", "case", "voter", "choice", "created_at"]
        read_only_fields = ["id", "case", "voter", "created_at"]