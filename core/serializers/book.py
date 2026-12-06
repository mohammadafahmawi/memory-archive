from rest_framework import serializers
from core.models import Book, Memory, Photo


class BookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Book
        fields = ["id", "title", "subtitle", "cover_photo", "created_by", "created_at"]
        read_only_fields = ["id", "created_by", "created_at"]


class BookCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    subtitle = serializers.CharField(max_length=200, required=False, allow_blank=True)
    memories = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=Memory.objects.all()),
        allow_empty=False,
    )
    photos_per_chapter = serializers.IntegerField(min_value=1, max_value=30, default=6)


class BookEntryCreateSerializer(serializers.Serializer):
    memory = serializers.PrimaryKeyRelatedField(queryset=Memory.objects.all())
    photo = serializers.PrimaryKeyRelatedField(queryset=Photo.objects.all())


class BookReorderSerializer(serializers.Serializer):
    photos = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        allow_empty=False,
    )