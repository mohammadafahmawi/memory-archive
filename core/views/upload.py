from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from core.models import Album, Photo
from core.serializers.photo import VIDEO_EXTENSIONS, PhotoSerializer
from core.services.image_processing import process_photo
from core.services.media_dates import process_video
from core.services.video_processing import add_video_thumbnail


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def album_upload(request, pk):
    try:
        album = Album.objects.get(pk=pk)
    except Album.DoesNotExist:
        return Response(
            {"success": False, "message": "Album not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    files = request.FILES.getlist("files")
    if not files:
        return Response(
            {
                "success": False,
                "message": "No files were sent. Use the field name 'files'.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    results = []
    created = 0

    for uploaded in files:
        is_video = uploaded.name.lower().endswith(VIDEO_EXTENSIONS)
        field = "video" if is_video else "image"

        serializer = PhotoSerializer(
            data={field: uploaded, "album": album.id},
            context={"request": request},
        )

        if serializer.is_valid():
            photo = serializer.save(uploaded_by=request.user)
            if photo.media_type == Photo.MediaType.IMAGE:
                process_photo(photo)
            else:
                process_video(photo)
                add_video_thumbnail(photo)
            created += 1
            results.append(
                {"name": uploaded.name, "success": True, "id": photo.id}
            )
        else:
            results.append(
                {
                    "name": uploaded.name,
                    "success": False,
                    "errors": serializer.errors,
                }
            )

    failed = len(files) - created

    return Response(
        {
            "success": created > 0,
            "message": f"{created} uploaded, {failed} failed.",
            "data": {"uploaded": created, "failed": failed, "results": results},
        },
        status=status.HTTP_201_CREATED if created else status.HTTP_400_BAD_REQUEST,
    )