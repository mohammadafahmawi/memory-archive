from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Person, SecretNote

MAX_LENGTH = 1000
MAX_PER_USER = 5


def _person_name(user):
    person = Person.objects.filter(user=user).first()
    return getattr(person, "name", None) or user.username


@api_view(["GET", "POST"])
def secret_notes(request):

    if request.method == "POST":
        text = str(request.data.get("text", "")).strip()
        if not text:
            return Response(
                {"success": False, "message": "Message is empty.",
                 "errors": {"text": ["Required."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(text) > MAX_LENGTH:
            return Response(
                {"success": False, "message": "Message is too long.",
                 "errors": {"text": [f"Max {MAX_LENGTH} characters."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if SecretNote.objects.filter(user=request.user).count() >= MAX_PER_USER:
            return Response(
                {"success": False, "message": "Too many messages."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        SecretNote.objects.create(user=request.user, text=text)
        return Response(
            {"success": True, "message": "Sent.", "data": {}},
            status=status.HTTP_201_CREATED,
        )

    if not request.user.is_staff:
        return Response(
            {"success": False, "message": "Forbidden."},
            status=status.HTTP_403_FORBIDDEN,
        )
    notes = SecretNote.objects.select_related("user")
    data = [
        {
            "id": n.id,
            "name": _person_name(n.user),
            "text": n.text,
            "created_at": n.created_at.isoformat(),
        }
        for n in notes
    ]
    return Response({"success": True, "message": "OK", "data": data})