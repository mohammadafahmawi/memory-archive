from django.db.models import Max
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from core.models import Person
from core.models.person import PersonPost
from core.serializers.person import PersonSerializer
from core.serializers.photo import PhotoSerializer

MAX_POSTS = 4


def _forbidden():
    return Response(
        {"success": False, "message": "You do not have permission to do this."},
        status=status.HTTP_403_FORBIDDEN,
    )


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def person_create(request):
    if not request.user.is_staff:
        return _forbidden()

    serializer = PersonSerializer(data=request.data, context={"request": request})

    if serializer.is_valid():
        person = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Person created successfully.",
                "data": PersonSerializer(person, context={"request": request}).data,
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
def person_list(request):
    people = Person.objects.prefetch_related("posts")
    serializer = PersonSerializer(people, many=True, context={"request": request})

    return Response(
        {
            "success": True,
            "message": "People retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def person_detail(request, pk):
    try:
        person = Person.objects.get(pk=pk)
    except Person.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Person not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    photos = person.photos.prefetch_related("people")
    data = PersonSerializer(person, context={"request": request}).data
    data["photos"] = PhotoSerializer(
        photos, many=True, context={"request": request}
    ).data

    return Response(
        {
            "success": True,
            "message": "Person retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
def person_delete(request, pk):
    try:
        person = Person.objects.get(pk=pk)
    except Person.DoesNotExist:
        return Response(
            {"success": False, "message": "Person not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not request.user.is_staff:
        return _forbidden()

    for post in person.posts.all():
        if post.image:
            post.image.delete(save=False)
    if person.avatar:
        person.avatar.delete(save=False)
    person.delete()

    return Response(
        {"success": True, "message": "Person deleted successfully."},
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def person_update(request, pk):
    if not request.user.is_staff:
        return _forbidden()

    try:
        person = Person.objects.get(pk=pk)
    except Person.DoesNotExist:
        return Response(
            {"success": False, "message": "Person not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = PersonSerializer(
        person, data=request.data, partial=True, context={"request": request}
    )

    if serializer.is_valid():
        person = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Person updated successfully.",
                "data": PersonSerializer(person, context={"request": request}).data,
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
@parser_classes([MultiPartParser, FormParser])
def person_post_add(request, pk):
    """رفع صور البروفايل (4 كحد أقصى) للمشرف فقط. اسم الحقل: files"""
    if not request.user.is_staff:
        return _forbidden()

    try:
        person = Person.objects.get(pk=pk)
    except Person.DoesNotExist:
        return Response(
            {"success": False, "message": "Person not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    files = request.FILES.getlist("files")
    if not files:
        return Response(
            {"success": False, "message": "No files were sent. Use the field name 'files'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if any(not (f.content_type or "").startswith("image/") for f in files):
        return Response(
            {"success": False, "message": "Only image files are allowed."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    existing = person.posts.count()
    if existing + len(files) > MAX_POSTS:
        return Response(
            {
                "success": False,
                "message": f"A profile can have at most {MAX_POSTS} photos.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    last = person.posts.aggregate(top=Max("position"))["top"]
    position = 0 if last is None else last + 1

    for uploaded in files:
        PersonPost.objects.create(person=person, image=uploaded, position=position)
        position += 1

    person = Person.objects.prefetch_related("posts").get(pk=pk)
    return Response(
        {
            "success": True,
            "message": "Photos added successfully.",
            "data": PersonSerializer(person, context={"request": request}).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["DELETE"])
def person_post_delete(request, pk, post_id):
    if not request.user.is_staff:
        return _forbidden()

    try:
        post = PersonPost.objects.get(pk=post_id, person_id=pk)
    except PersonPost.DoesNotExist:
        return Response(
            {"success": False, "message": "Photo not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if post.image:
        post.image.delete(save=False)
    post.delete()

    person = Person.objects.prefetch_related("posts").get(pk=pk)
    return Response(
        {
            "success": True,
            "message": "Photo deleted successfully.",
            "data": PersonSerializer(person, context={"request": request}).data,
        },
        status=status.HTTP_200_OK,
    )