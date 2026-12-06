from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from core.models import Person, Photo, PhotoStar, Term
from core.permissions import can_modify
from core.serializers.comment import CommentSerializer
from core.serializers.photo import PhotoSerializer
from core.services.image_processing import process_photo


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def photo_upload(request):
    serializer = PhotoSerializer(data=request.data, context={"request": request})

    if serializer.is_valid():
        photo = serializer.save(uploaded_by=request.user)
        if photo.media_type == Photo.MediaType.IMAGE:
            process_photo(photo)
        return Response(
            {
                "success": True,
                "message": "Photo uploaded successfully.",
                "data": PhotoSerializer(photo, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            "success": False,
            "message": "Validation failed.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(["GET"])
def photo_list(request):
    photos = Photo.objects.prefetch_related("people", "stars", "terms")
    album = request.query_params.get("album")
    person = request.query_params.get("person")
    term = request.query_params.get("term")
    date_from = request.query_params.get("date_from")
    date_to = request.query_params.get("date_to")
    search = request.query_params.get("search")
    media_type = request.query_params.get("media_type")

    for name, value in (("album", album), ("person", person), ("term", term)):
        if value and not value.isdigit():
            return Response(
                {"success": False, "message": f"Invalid value for '{name}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    for name, value in (("date_from", date_from), ("date_to", date_to)):
        if value and parse_date(value) is None:
            return Response(
                {
                    "success": False,
                    "message": f"Invalid date for '{name}'. Use YYYY-MM-DD.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

    if media_type and media_type not in ("image", "video"):
        return Response(
            {
                "success": False,
                "message": "Invalid value for 'media_type'. Use image or video.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if album:
        photos = photos.filter(album_id=album)
    if person:
        photos = photos.filter(people__id=person)
    if term:
        photos = photos.filter(terms__id=term)
    if date_from:
        photos = photos.filter(taken_at__date__gte=date_from)
    if date_to:
        photos = photos.filter(taken_at__date__lte=date_to)
    if search:
        photos = photos.filter(caption__icontains=search)
    if media_type:
        photos = photos.filter(media_type=media_type)

    serializer = PhotoSerializer(photos, many=True, context={"request": request})

    return Response(
        {
            "success": True,
            "message": "Photos retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def photo_detail(request, pk):
    try:
        photo = Photo.objects.prefetch_related("people", "terms").get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Photo not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    data = PhotoSerializer(photo, context={"request": request}).data
    data["comments"] = CommentSerializer(photo.comments.all(), many=True).data

    return Response(
        {
            "success": True,
            "message": "Photo retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
def photo_delete(request, pk):
    try:
        photo = Photo.objects.get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    if not can_modify(request.user, photo.uploaded_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if photo.image:
        photo.image.delete(save=False)
    if photo.thumbnail:
        photo.thumbnail.delete(save=False)
    if photo.video:
        photo.video.delete(save=False)
    photo.delete()

    return Response(
        {"success": True, "message": "Photo deleted successfully."},
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def photo_update(request, pk):
    try:
        photo = Photo.objects.get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = PhotoSerializer(
        photo, data=request.data, partial=True, context={"request": request}
    )
    if not can_modify(request.user, photo.uploaded_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if serializer.is_valid():
        photo = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Photo updated successfully.",
                "data": PhotoSerializer(photo, context={"request": request}).data,
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            "success": False,
            "message": "Validation failed.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(["POST"])
def photo_star(request, pk):
    try:
        photo = Photo.objects.get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    star, created = PhotoStar.objects.get_or_create(photo=photo, user=request.user)
    if not created:
        star.delete()

    return Response(
        {
            "success": True,
            "message": "Star added." if created else "Star removed.",
            "data": {
                "starred": created,
                "star_count": photo.stars.count(),
            },
        },
        status=status.HTTP_200_OK,
    )


def _read_id_list(request, key):
    ids = request.data.get(key)
    if not isinstance(ids, list) or not all(
        isinstance(item, int) and not isinstance(item, bool) for item in ids
    ):
        return None
    return set(ids)


@api_view(["POST"])
@parser_classes([JSONParser])
def photo_set_people(request, pk):
    try:
        photo = Photo.objects.get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    unique_ids = _read_id_list(request, "people")
    if unique_ids is None:
        return Response(
            {"success": False, "message": "'people' must be a list of ids."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    people = Person.objects.filter(id__in=unique_ids)
    if people.count() != len(unique_ids):
        return Response(
            {"success": False, "message": "Unknown person in the list."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    photo.people.set(people)

    return Response(
        {
            "success": True,
            "message": "People updated successfully.",
            "data": {"people": sorted(unique_ids)},
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@parser_classes([JSONParser])
def photo_set_terms(request, pk):
    try:
        photo = Photo.objects.get(pk=pk)
    except Photo.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    unique_ids = _read_id_list(request, "terms")
    if unique_ids is None:
        return Response(
            {"success": False, "message": "'terms' must be a list of ids."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    terms = Term.objects.filter(id__in=unique_ids)
    if terms.count() != len(unique_ids):
        return Response(
            {"success": False, "message": "Unknown term in the list."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    photo.terms.set(terms)

    return Response(
        {
            "success": True,
            "message": "Terms updated successfully.",
            "data": {
                "terms": [
                    {"id": term.id, "word": term.word}
                    for term in terms.order_by("word")
                ]
            },
        },
        status=status.HTTP_200_OK,
    )