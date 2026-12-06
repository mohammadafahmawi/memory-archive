from rest_framework import serializers

from core.models import Term


class TermSerializer(serializers.ModelSerializer):
    first_said_by_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    photo_count = serializers.SerializerMethodField()
    previews = serializers.SerializerMethodField()

    class Meta:
        model = Term
        fields = [
            "id",
            "word",
            "meaning",
            "origin_story",
            "first_said_by",
            "first_said_by_name",
            "photos",
            "photo_count",
            "previews",
            "created_by",
            "created_by_name",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "created_at",
            "first_said_by_name",
            "created_by_name",
            "photo_count",
            "previews",
        ]

    def get_first_said_by_name(self, obj):
        return obj.first_said_by.name if obj.first_said_by else None

    def get_created_by_name(self, obj):
        return obj.created_by.username if obj.created_by else None

    def get_photo_count(self, obj):
        return len(obj.photos.all())

    def get_previews(self, obj):

        urls = []
        for photo in obj.photos.all():
            source = photo.thumbnail or photo.image
            if source:
                urls.append(source.url)
            if len(urls) == 3:
                break
        return urls