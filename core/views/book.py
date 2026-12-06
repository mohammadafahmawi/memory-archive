from django.db import transaction
from django.db.models import Count, Max
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Book, BookEntry, Photo
from core.permissions import can_modify
from core.serializers.book import (
    BookCreateSerializer,
    BookEntryCreateSerializer,
    BookReorderSerializer,
    BookSerializer,
)
from core.serializers.photo import PhotoSerializer


def _author_name(user):
    if user is None:
        return None
    person = getattr(user, "person", None)
    return person.name if person else user.username


@api_view(["POST"])
def book_create(request):
    serializer = BookCreateSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Validation failed.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    data = serializer.validated_data
    memories = list(dict.fromkeys(data["memories"]))
    per_chapter = data["photos_per_chapter"]

    with transaction.atomic():
        book = Book.objects.create(
            title=data["title"],
            subtitle=data.get("subtitle", ""),
            created_by=request.user,
        )

        used_photo_ids = set()
        entries_count = 0

        for memory in memories:
            candidates = (
                memory.photos.filter(media_type=Photo.MediaType.IMAGE)
                .annotate(star_total=Count("stars"))
                .order_by("-star_total", "taken_at", "id")
            )
            position = 0
            for photo in candidates:
                if position >= per_chapter:
                    break
                if photo.id in used_photo_ids:
                    continue
                BookEntry.objects.create(
                    book=book, memory=memory, photo=photo, position=position
                )
                used_photo_ids.add(photo.id)
                position += 1
                entries_count += 1

        if used_photo_ids:
            book.cover_photo = (
                Photo.objects.filter(id__in=used_photo_ids)
                .annotate(star_total=Count("stars"))
                .order_by("-star_total", "id")
                .first()
            )
            book.save(update_fields=["cover_photo"])

    return Response(
        {
            "success": True,
            "message": "Book created successfully.",
            "data": {**BookSerializer(book).data, "entries_count": entries_count},
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def book_list(request):
    books = Book.objects.all()
    serializer = BookSerializer(books, many=True)

    return Response(
        {
            "success": True,
            "message": "Books retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def book_detail(request, pk):
    try:
        book = Book.objects.select_related("cover_photo").get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    entries = (
        book.entries.select_related("memory", "photo")
        .prefetch_related("photo__people", "photo__stars", "photo__comments__author")
        .order_by("memory__start_date", "memory_id", "position", "id")
    )

    chapters = []
    current = None
    for entry in entries:
        if current is None or current["id"] != entry.memory_id:
            memory = entry.memory
            current = {
                "id": memory.id,
                "title": memory.title,
                "story": memory.story,
                "start_date": memory.start_date,
                "end_date": memory.end_date,
                "photos": [],
            }
            chapters.append(current)

        photo_data = dict(
            PhotoSerializer(entry.photo, context={"request": request}).data
        )
        photo_data["comments"] = [
            {"id": c.id, "author": _author_name(c.author), "text": c.text}
            for c in entry.photo.comments.all()
        ]
        current["photos"].append(photo_data)

    data = dict(BookSerializer(book).data)
    data["cover"] = (
        PhotoSerializer(book.cover_photo, context={"request": request}).data
        if book.cover_photo
        else None
    )
    data["chapters"] = chapters

    return Response(
        {
            "success": True,
            "message": "Book retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
def book_update(request, pk):
    try:
        book = Book.objects.get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, book.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = BookSerializer(book, data=request.data, partial=True)

    if serializer.is_valid():
        cover = serializer.validated_data.get("cover_photo")
        if cover is not None and not book.entries.filter(photo=cover).exists():
            return Response(
                {
                    "success": False,
                    "message": "Validation failed.",
                    "errors": {
                        "cover_photo": ["The cover must be a photo from this book."]
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        book = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Book updated successfully.",
                "data": BookSerializer(book).data,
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
def book_photo_add(request, pk):
    try:
        book = Book.objects.get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, book.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = BookEntryCreateSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Validation failed.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    memory = serializer.validated_data["memory"]
    photo = serializer.validated_data["photo"]
    if photo.media_type != Photo.MediaType.IMAGE:
        return Response(
            {
                "success": False,
                "message": "Only photos can be added to the book, not videos.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not memory.photos.filter(pk=photo.pk).exists():
        return Response(
            {"success": False, "message": "This photo does not belong to that memory."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if book.entries.filter(photo=photo).exists():
        return Response(
            {"success": False, "message": "This photo is already in the book."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    last = book.entries.filter(memory=memory).aggregate(Max("position"))["position__max"]
    position = 0 if last is None else last + 1

    BookEntry.objects.create(book=book, memory=memory, photo=photo, position=position)

    return Response(
        {
            "success": True,
            "message": "Photo added to the book.",
            "data": {"memory": memory.id, "photo": photo.id, "position": position},
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["DELETE"])
def book_photo_remove(request, pk, photo_id):
    try:
        book = Book.objects.get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, book.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        entry = book.entries.get(photo_id=photo_id)
    except BookEntry.DoesNotExist:
        return Response(
            {"success": False, "message": "This photo is not in the book."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if book.cover_photo_id == photo_id:
        book.cover_photo = None
        book.save(update_fields=["cover_photo"])

    entry.delete()

    return Response(
        {"success": True, "message": "Photo removed from the book."},
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
def book_chapter_reorder(request, pk, memory_id):
    try:
        book = Book.objects.get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, book.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = BookReorderSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Validation failed.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    photo_ids = serializer.validated_data["photos"]
    entries = list(book.entries.filter(memory_id=memory_id))

    if not entries:
        return Response(
            {"success": False, "message": "This chapter is not in the book."},
            status=status.HTTP_404_NOT_FOUND,
        )

    current_ids = {entry.photo_id for entry in entries}
    if len(photo_ids) != len(set(photo_ids)) or set(photo_ids) != current_ids:
        return Response(
            {
                "success": False,
                "message": "The list must contain exactly the photos of this chapter, each once.",
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    by_photo = {entry.photo_id: entry for entry in entries}
    with transaction.atomic():
        for position, photo_id in enumerate(photo_ids):
            by_photo[photo_id].position = position
        BookEntry.objects.bulk_update(entries, ["position"])

    return Response(
        {
            "success": True,
            "message": "Chapter reordered successfully.",
            "data": {"memory": memory_id, "photos": photo_ids},
        },
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
def book_delete(request, pk):
    try:
        book = Book.objects.get(pk=pk)
    except Book.DoesNotExist:
        return Response(
            {"success": False, "message": "Book not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, book.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    book.delete()

    return Response(
        {"success": True, "message": "Book deleted successfully."},
        status=status.HTTP_200_OK,
    )