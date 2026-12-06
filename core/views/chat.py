import logging

from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.crews.archive_chat.service import AIDisabled, ask_archive

logger = logging.getLogger(__name__)

MAX_QUESTION = 500


@api_view(["GET", "POST"])
def chat(request):
    if request.method == "GET":
        return Response(
            {"success": True, "message": "OK",
             "data": {"enabled": settings.AI_ENABLED}}
        )

    question = str(request.data.get("question", "")).strip()
    if not question:
        return Response(
            {"success": False, "message": "Question is empty.",
             "errors": {"question": ["Required."]}},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(question) > MAX_QUESTION:
        return Response(
            {"success": False, "message": "Question is too long.",
             "errors": {"question": [f"Max {MAX_QUESTION} characters."]}},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = ask_archive(question)
    except AIDisabled:
        return Response(
            {"success": False, "message": "AI features are not enabled."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    except Exception:
        logger.exception("Archive chat failed")
        return Response(
            {"success": False, "message": "The assistant could not answer."},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response({"success": True, "message": "OK", "data": result})