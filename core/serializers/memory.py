from rest_framework import serializers

from core.models import Memory


class MemorySerializer(serializers.ModelSerializer):
    photo_count = serializers.SerializerMethodField()
    previews = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Memory
        fields = [
            "id",
            "title",
            "story",
            "start_date",
            "end_date",
            "photos",
            "photo_count",
            "previews",
            "is_ai_generated",
            "created_by",
            "created_by_name",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "is_ai_generated",
            "created_by",
            "created_at",
        ]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError(
                {"end_date": "The end date cannot be before the start date."}
            )
        return attrs

    def get_photo_count(self, obj):
        return len(obj.photos.all())

    def get_previews(self, obj):
        urls = []
        for photo in obj.photos.all():
            file = photo.thumbnail or photo.image
            if file:
                urls.append(file.url)
            if len(urls) == 3:
                break
        return urls

    def get_created_by_name(self, obj):
        user = obj.created_by
        if user is None:
            return None
        person = getattr(user, "person", None)
        return person.name if person else user.username