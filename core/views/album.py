from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Album
from core.serializers.album import AlbumSerializer
from core.serializers.photo import PhotoSerializer


@api_view(["POST"])
def album_create(request):
    serializer = AlbumSerializer(data=request.data)

    if serializer.is_valid():
        album = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Album created successfully.",
                "data": AlbumSerializer(album).data,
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
def album_list(request):
    albums = Album.objects.all()
    serializer = AlbumSerializer(albums, many=True, context={"request": request})

    return Response(
        {
            "success": True,
            "message": "Albums retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def album_detail(request, pk):
    try:
        album = Album.objects.get(pk=pk)
    except Album.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Album not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    photos = album.photos.prefetch_related("people")
    data = AlbumSerializer(album, context={"request": request}).data
    data["photos"] = PhotoSerializer(
        photos, many=True, context={"request": request}
    ).data

    return Response(
        {
            "success": True,
            "message": "Album retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
def album_update(request, pk):
    try:
        album = Album.objects.get(pk=pk)
    except Album.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Album not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = AlbumSerializer(album, data=request.data, partial=True)

    if serializer.is_valid():
        album = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Album updated successfully.",
                "data": AlbumSerializer(album).data,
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


@api_view(["DELETE"])
def album_delete(request, pk):
    try:
        album = Album.objects.get(pk=pk)
    except Album.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Album not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    if not request.user.is_staff:
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    photos = list(album.photos.all())

    with transaction.atomic():
        album.photos.all().delete()
        album.delete()

    for photo in photos:
        for field in (photo.image, photo.thumbnail, photo.video):
            if field:
                field.delete(save=False)

    return Response(
        {
            "success": True,
            "message": "Album deleted successfully.",
            "data": {"deleted_photos": len(photos)},
        },
        status=status.HTTP_200_OK,
    )