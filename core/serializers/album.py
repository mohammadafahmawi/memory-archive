from django.db.models import Count
from rest_framework import serializers
from core.models import Album, Photo


class AlbumSerializer(serializers.ModelSerializer):
    photo_count = serializers.SerializerMethodField()
    video_count = serializers.SerializerMethodField()
    cover = serializers.SerializerMethodField()

    class Meta:
        model = Album
        fields = [
            "id",
            "name",
            "description",
            "event_date",
            "photo_count",
            "video_count",
            "cover",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_photo_count(self, obj):
        return obj.photos.filter(media_type=Photo.MediaType.IMAGE).count()

    def get_video_count(self, obj):
        return obj.photos.filter(media_type=Photo.MediaType.VIDEO).count()

    def get_cover(self, obj):
        photo = (
            obj.photos.filter(media_type=Photo.MediaType.IMAGE)
            .annotate(star_total=Count("stars"))
            .order_by("-star_total", "taken_at", "id")
            .first()
        )
        if photo is None:
            return None

        file = photo.thumbnail or photo.image
        if not file:
            return None

        request = self.context.get("request")
        return request.build_absolute_uri(file.url) if request else file.url