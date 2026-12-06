from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from core.models import Comment
from core.serializers.comment import CommentSerializer
from core.permissions import can_modify


@api_view(["POST"])
def comment_create(request):
    serializer = CommentSerializer(data=request.data)

    if serializer.is_valid():
        comment = serializer.save(author=request.user)
        return Response(
            {
                "success": True,
                "message": "Comment created successfully.",
                "data": CommentSerializer(comment).data,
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
@api_view(["DELETE"])
def comment_delete(request, pk):
    try:
        comment = Comment.objects.get(pk=pk)
    except Comment.DoesNotExist:
        return Response(
            {"success": False, "message": "Comment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    if not can_modify(request.user, comment.author):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    comment.delete()

    return Response(
        {"success": True, "message": "Comment deleted successfully."},
        status=status.HTTP_200_OK,
    )
@api_view(["PUT", "PATCH"])
def comment_update(request, pk):
    try:
        comment = Comment.objects.get(pk=pk)
    except Comment.DoesNotExist:
        return Response(
            {"success": False, "message": "Comment not found."},
            status=status.HTTP_404_NOT_FOUND,
        )
    if not can_modify(request.user, comment.author):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = CommentSerializer(comment, data=request.data, partial=True)

    if serializer.is_valid():
        comment = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Comment updated successfully.",
                "data": CommentSerializer(comment).data,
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