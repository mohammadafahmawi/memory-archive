from rest_framework import serializers

from core.models import Photo

VIDEO_EXTENSIONS = (".mp4", ".mov", ".webm", ".m4v")


class PhotoSerializer(serializers.ModelSerializer):
    star_count = serializers.SerializerMethodField()
    starred_by_me = serializers.SerializerMethodField()
    terms = serializers.SerializerMethodField()

    class Meta:
        model = Photo
        fields = [
            "id",
            "media_type",
            "image",
            "video",
            "thumbnail",
            "caption",
            "taken_at",
            "latitude",
            "longitude",
            "album",
            "people",
            "terms",
            "uploaded_by",
            "star_count",
            "starred_by_me",
            "created_at",
        ]
        read_only_fields = ["id", "media_type", "thumbnail", "uploaded_by", "created_at"]

    def validate_video(self, value):
        if value and not value.name.lower().endswith(VIDEO_EXTENSIONS):
            raise serializers.ValidationError(
                "Unsupported video format. Use mp4, mov, webm or m4v."
            )
        return value

    def validate(self, attrs):
        image = attrs.get("image")
        video = attrs.get("video")

        if self.instance is None:
            if bool(image) == bool(video):
                raise serializers.ValidationError(
                    "Send exactly one of 'image' or 'video'."
                )
        else:
            if self.instance.media_type == Photo.MediaType.VIDEO and image:
                raise serializers.ValidationError(
                    {"image": "This item is a video, it cannot take an image."}
                )
            if self.instance.media_type == Photo.MediaType.IMAGE and video:
                raise serializers.ValidationError(
                    {"video": "This item is an image, it cannot take a video."}
                )
        return attrs

    def create(self, validated_data):
        if validated_data.get("video"):
            validated_data["media_type"] = Photo.MediaType.VIDEO
        else:
            validated_data["media_type"] = Photo.MediaType.IMAGE
        return super().create(validated_data)

    def get_star_count(self, obj):
        return len(obj.stars.all())

    def get_starred_by_me(self, obj):
        request = self.context.get("request")
        if request is None or not request.user.is_authenticated:
            return False
        return any(star.user_id == request.user.id for star in obj.stars.all())

    def get_terms(self, obj):

        return [{"id": term.id, "word": term.word} for term in obj.terms.all()]