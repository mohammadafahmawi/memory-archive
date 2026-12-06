from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Term
from core.permissions import can_modify
from core.serializers.photo import PhotoSerializer
from core.serializers.term import TermSerializer


@api_view(["POST"])
def term_create(request):
    serializer = TermSerializer(data=request.data, context={"request": request})

    if serializer.is_valid():
        term = serializer.save(created_by=request.user)
        return Response(
            {
                "success": True,
                "message": "Term created successfully.",
                "data": TermSerializer(term, context={"request": request}).data,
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
def term_list(request):
    terms = Term.objects.select_related("first_said_by", "created_by").prefetch_related(
        "photos"
    )

    search = request.query_params.get("search")
    if search:
        terms = terms.filter(Q(word__icontains=search) | Q(meaning__icontains=search))

    serializer = TermSerializer(terms, many=True, context={"request": request})

    return Response(
        {
            "success": True,
            "message": "Terms retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def term_detail(request, pk):
    try:
        term = Term.objects.get(pk=pk)
    except Term.DoesNotExist:
        return Response(
            {"success": False, "message": "Term not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    photos = term.photos.prefetch_related("people", "stars")
    data = TermSerializer(term, context={"request": request}).data
    data["photos"] = PhotoSerializer(
        photos, many=True, context={"request": request}
    ).data

    return Response(
        {
            "success": True,
            "message": "Term retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
def term_update(request, pk):
    try:
        term = Term.objects.get(pk=pk)
    except Term.DoesNotExist:
        return Response(
            {"success": False, "message": "Term not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, term.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = TermSerializer(
        term, data=request.data, partial=True, context={"request": request}
    )

    if serializer.is_valid():
        term = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Term updated successfully.",
                "data": TermSerializer(term, context={"request": request}).data,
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
def term_delete(request, pk):
    try:
        term = Term.objects.get(pk=pk)
    except Term.DoesNotExist:
        return Response(
            {"success": False, "message": "Term not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, term.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    term.delete()

    return Response(
        {"success": True, "message": "Term deleted successfully."},
        status=status.HTTP_200_OK,
    )