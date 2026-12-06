from django.contrib.auth import get_user_model
from rest_framework import serializers

from core.models import Person, PhotoStar
from core.models.person import PersonPost

User = get_user_model()


class PersonPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = PersonPost
        fields = ["id", "image", "caption", "position"]
        read_only_fields = fields


class PersonSerializer(serializers.ModelSerializer):
    photo_count = serializers.SerializerMethodField()
    star_count = serializers.SerializerMethodField()
    posts = PersonPostSerializer(many=True, read_only=True)
    user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), required=False, allow_null=True
    )
    username = serializers.SerializerMethodField()

    class Meta:
        model = Person
        fields = [
            "id",
            "name",
            "nickname",
            "avatar",
            "secret_message",
            "user",
            "username",
            "photo_count",
            "star_count",
            "posts",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "photo_count",
            "star_count",
            "posts",
            "username",
        ]

    def get_photo_count(self, obj):
        return obj.photos.count()

    def get_star_count(self, obj):
        return PhotoStar.objects.filter(photo__people=obj).count()

    def get_username(self, obj):
        return obj.user.username if obj.user else None

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not (user and user.is_authenticated and user.is_staff):
            data.pop("secret_message", None)
        return data