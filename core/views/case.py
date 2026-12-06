from datetime import timedelta

from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from core.models import Case, CaseVote
from core.permissions import can_modify
from core.serializers.case import CaseSerializer
from core.serializers.case_vote import CaseVoteSerializer

VOTING_HOURS = 24


def _close_if_due(case):
    if case.status != Case.Status.OPEN:
        return case
    if case.voting_ends_at is None or timezone.now() < case.voting_ends_at:
        return case

    guilty = case.votes.filter(choice=Case.Verdict.GUILTY).count()
    innocent = case.votes.filter(choice=Case.Verdict.INNOCENT).count()

    if guilty > innocent:
        case.verdict = Case.Verdict.GUILTY
    elif innocent > guilty:
        case.verdict = Case.Verdict.INNOCENT
    else:
        case.verdict = ""

    case.status = Case.Status.CLOSED
    case.closed_at = timezone.now()
    case.save(update_fields=["status", "verdict", "closed_at"])
    return case


@api_view(["POST"])
def case_create(request):
    serializer = CaseSerializer(data=request.data)

    if serializer.is_valid():
        case = serializer.save(
            filed_by=request.user,
            voting_ends_at=timezone.now() + timedelta(hours=VOTING_HOURS),
        )
        return Response(
            {
                "success": True,
                "message": "Case filed successfully.",
                "data": CaseSerializer(case).data,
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
def case_list(request):
    for case in Case.objects.filter(
        status=Case.Status.OPEN, voting_ends_at__lte=timezone.now()
    ):
        _close_if_due(case)

    cases = Case.objects.all()

    status_filter = request.query_params.get("status")
    if status_filter:
        if status_filter not in (Case.Status.OPEN, Case.Status.CLOSED):
            return Response(
                {"success": False, "message": "Invalid value for 'status'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cases = cases.filter(status=status_filter)

    serializer = CaseSerializer(cases, many=True)

    return Response(
        {
            "success": True,
            "message": "Cases retrieved successfully.",
            "data": serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def case_detail(request, pk):
    try:
        case = Case.objects.get(pk=pk)
    except Case.DoesNotExist:
        return Response(
            {"success": False, "message": "Case not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    case = _close_if_due(case)

    data = CaseSerializer(case).data
    my_vote = case.votes.filter(voter=request.user).first()
    data["my_vote"] = my_vote.choice if my_vote else None

    return Response(
        {
            "success": True,
            "message": "Case retrieved successfully.",
            "data": data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
def case_vote(request, pk):
    try:
        case = Case.objects.get(pk=pk)
    except Case.DoesNotExist:
        return Response(
            {"success": False, "message": "Case not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    case = _close_if_due(case)

    if case.status != Case.Status.OPEN:
        return Response(
            {"success": False, "message": "Voting on this case has ended."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    person = getattr(request.user, "person", None)
    if person is not None and case.accused_id == person.id:
        return Response(
            {
                "success": False,
                "message": "The accused cannot vote on their own case.",
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = CaseVoteSerializer(data=request.data)

    if serializer.is_valid():
        vote, created = CaseVote.objects.update_or_create(
            case=case,
            voter=request.user,
            defaults={"choice": serializer.validated_data["choice"]},
        )
        return Response(
            {
                "success": True,
                "message": "Vote recorded." if created else "Vote updated.",
                "data": CaseVoteSerializer(vote).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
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
def case_delete(request, pk):
    try:
        case = Case.objects.get(pk=pk)
    except Case.DoesNotExist:
        return Response(
            {"success": False, "message": "Case not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if not can_modify(request.user, case.filed_by):
        return Response(
            {"success": False, "message": "You do not have permission to do this."},
            status=status.HTTP_403_FORBIDDEN,
        )

    case.delete()

    return Response(
        {"success": True, "message": "Case deleted successfully."},
        status=status.HTTP_200_OK,
    )