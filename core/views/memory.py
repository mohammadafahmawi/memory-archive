from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from core.models import Memory
from core.permissions import can_modify
from core.serializers.memory import MemorySerializer
from core.serializers.photo import PhotoSerializer


@api_view(["POST"])
def memory_create(request):
    serializer = MemorySerializer(data=request.data)

    if serializer.is_valid():
        memory = serializer.save(created_by=request.user)
        return Response(
            {
                "success": True,
                "message": "Memory created successfully.",
                "data": MemorySerializer(memory).data,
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
def memory_list(request):
    memories = Memory.objects.select_related("created_by").prefetch_related("photos")
    serializer = MemorySerializer(memories, many=True)

    return Response(
        {
            "success": True,
            "message": "Memories retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def memory_detail(request, pk):
    try:
        memory = Memory.objects.get(pk=pk)
    except Memory.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Memory not found.",
            },
            status=status.HTTP_404_NOT_FOUND,
        )

    photos = memory.photos.prefetch_related("people", "stars", "terms")
    data = MemorySerializer(memory).data
    data["photos"] = PhotoSerializer(
        photos, many=True, context={"request": request}
    ).data

    return Response(
        {
            "success": True,
            "message": "Memory retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["DELETE"])
def memory_delete(request, pk):
    try:
        memory = Memory.objects.get(pk=pk)
    except Memory.DoesNotExist:
        return Response(
            {"success": False, "message": "Memory not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, memory.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    memory.delete()

    return Response(
        {"success": True, "message": "Memory deleted successfully."},
        status=status.HTTP_200_OK,
    )


@api_view(["PUT", "PATCH"])
def memory_update(request, pk):
    try:
        memory = Memory.objects.get(pk=pk)
    except Memory.DoesNotExist:
        return Response(
            {"success": False, "message": "Memory not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, memory.created_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = MemorySerializer(memory, data=request.data, partial=True)

    if serializer.is_valid():
        memory = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Memory updated successfully.",
                "data": MemorySerializer(memory).data,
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