import secrets

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from core.serializers.auth import LoginSerializer, UserSerializer

User = get_user_model()


def _invite_ok(value):
    """مقارنة كود الدعوة بطريقة آمنة."""
    expected = str(settings.INVITE_CODE).strip().encode("utf-8")
    given = str(value or "").strip().encode("utf-8")
    return secrets.compare_digest(given, expected)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def register(request):
    return Response(
        {"success": False, "message": "Registration is closed."},
        status=status.HTTP_403_FORBIDDEN,
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login(request):
    serializer = LoginSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Validation failed.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    invalid = Response(
        {
            "success": False,
            "message": "Invalid username, password or invite code.",
        },
        status=status.HTTP_401_UNAUTHORIZED,
    )

    if not _invite_ok(request.data.get("invite_code")):
        return invalid

    user = authenticate(
        username=serializer.validated_data["username"],
        password=serializer.validated_data["password"],
    )

    if user is None:
        return invalid

    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {
            "success": True,
            "message": "Logged in successfully.",
            "data": {"token": token.key, "user": UserSerializer(user).data},
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def change_password(request):
    """تغيير كلمة السر من صفحة الدخول: اسم المستخدم + الحالية + كود الدعوة."""
    username = str(request.data.get("username") or "").strip()
    old_password = request.data.get("old_password") or ""
    new_password = request.data.get("new_password") or ""

    invalid = Response(
        {
            "success": False,
            "message": "Invalid username, password or invite code.",
        },
        status=status.HTTP_401_UNAUTHORIZED,
    )

    if not _invite_ok(request.data.get("invite_code")):
        return invalid

    user = authenticate(username=username, password=old_password)
    if user is None:
        return invalid

    if new_password == old_password:
        return Response(
            {
                "success": False,
                "message": "The new password must be different.",
                "errors": {"new_password": ["same"]},
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_password(new_password, user)
    except ValidationError as error:
        return Response(
            {
                "success": False,
                "message": "The new password is not strong enough.",
                "errors": {"new_password": list(error.messages)},
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])

    return Response(
        {"success": True, "message": "Password changed successfully."},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def me(request):
    return Response(
        {
            "success": True,
            "message": "User retrieved successfully.",
            "data": UserSerializer(request.user).data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def user_list(request):

    if not request.user.is_staff:
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    users = User.objects.order_by("id")
    return Response(
        {
            "success": True,
            "message": "Users retrieved successfully.",
            "data": UserSerializer(users, many=True).data,
        },
        status=status.HTTP_200_OK,
    )