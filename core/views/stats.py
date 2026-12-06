from django.db.models import Count
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Album, Comment, Memory, Person, Photo

TITLES = [
    ("uploads", "المصور الرسمي"),
    ("appearances", "نجم الصور"),
    ("comments", "الأكثر تعليقًا"),
    ("cases_against", "المتهم الأول"),
    ("terms_started", "صانع الكلمات"),
]


def _winners(rows, key):
    best = max((row[key] for row in rows), default=0)
    if best == 0:
        return []
    return [row["id"] for row in rows if row[key] == best]


@api_view(["GET"])
def group_stats(request):
    people = Person.objects.annotate(
        uploads_count=Count("user__uploaded_photos", distinct=True),
        appearances_count=Count("photos", distinct=True),
        comments_count=Count("user__comments", distinct=True),
        cases_count=Count("cases_against", distinct=True),
        terms_count=Count("terms_started", distinct=True),
    ).order_by("name")

    rows = [
        {
            "id": person.id,
            "name": person.name,
            "nickname": person.nickname,
            "uploads": person.uploads_count,
            "appearances": person.appearances_count,
            "comments": person.comments_count,
            "cases_against": person.cases_count,
            "terms_started": person.terms_count,
            "titles": [],
        }
        for person in people
    ]

    rows_by_id = {row["id"]: row for row in rows}
    for key, title in TITLES:
        for person_id in _winners(rows, key):
            rows_by_id[person_id]["titles"].append(title)

    return Response(
        {
            "success": True,
            "message": "Stats retrieved successfully.",
            "data": {
                "totals": {
                    "photos": Photo.objects.count(),
                    "albums": Album.objects.count(),
                    "people": Person.objects.count(),
                    "comments": Comment.objects.count(),
                    "memories": Memory.objects.count(),
                },
                "people": rows,
            },
        },
        status=status.HTTP_200_OK,
    )