import random

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Person, Photo
from core.serializers.photo import PhotoSerializer


def _int_param(request, name, default, minimum, maximum):
    raw = request.query_params.get(name)
    if raw is None:
        return default, None
    if not raw.isdigit():
        return None, f"Invalid value for '{name}'."
    value = int(raw)
    if value < minimum or value > maximum:
        return None, f"'{name}' must be between {minimum} and {maximum}."
    return value, None


@api_view(["GET"])
def intro_media(request):
    photos_count, error = _int_param(request, "photos", 24, 1, 60)
    if error:
        return Response(
            {"success": False, "message": error},
            status=status.HTTP_400_BAD_REQUEST,
        )

    videos_count, error = _int_param(request, "videos", 6, 0, 20)
    if error:
        return Response(
            {"success": False, "message": error},
            status=status.HTTP_400_BAD_REQUEST,
        )

    images = list(
        Photo.objects.filter(media_type=Photo.MediaType.IMAGE)
        .order_by("?")
        .prefetch_related("people", "stars")[:photos_count]
    )
    videos = list(
        Photo.objects.filter(media_type=Photo.MediaType.VIDEO)
        .order_by("?")
        .prefetch_related("people", "stars")[:videos_count]
    )

    items = images + videos
    random.shuffle(items)

    serializer = PhotoSerializer(items, many=True, context={"request": request})

    return Response(
        {
            "success": True,
            "message": "Intro media retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def intro_me(request):
    """المقدمة الشخصية: رسالة الصديق المسجّل دخوله وصور بروفايله."""
    person = (
        Person.objects.filter(user=request.user)
        .prefetch_related("posts")
        .first()
    )

    if person is None:
        data = {"name": "", "message": "", "photos": []}
    else:
        photos = [
            request.build_absolute_uri(post.image.url)
            for post in person.posts.all()
            if post.image
        ]
        data = {
            "name": person.name,
            "message": person.secret_message,
            "photos": photos,
        }

    return Response(
        {
            "success": True,
            "message": "Personal intro retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )