
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import (
    UserProfile,
    Incident,
    TrustedContact,
    EmergencyAlert,
    Journey,
    SupportResource,
    Notification,
    Donation
)

from .serializers import (
    RegistrationSerializer,
    ProfileSerializer,
    IncidentSerializer,
    TrustedContactSerializer,
    EmergencyAlertSerializer,
    JourneySerializer,
    SupportResourceSerializer,
    NotificationSerializer
)

from django.db import transaction
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
import requests

from .models import Donation
from .serializers import DonationSerializer
from .mpesa import initiate_stk_push

class RegisterThrottle(AnonRateThrottle):
    """Limits how many accounts one visitor (IP address) can create."""

    scope = "register"
    rate = "20/hour"  # generous, so normal demo testing is not blocked


class RegisterView(APIView):
    """
    POST /api/auth/register/

    Creates a HERGUARD account (user + profile).
    The account is NOT logged in automatically: the user logs in next.
    """

    # Anyone can register, including visitors who are not logged in.
    permission_classes = [AllowAny]

    # No session authentication here, so an old login cookie cannot
    # cause a confusing CSRF error while registering.
    authentication_classes = []

    # Slows down scripts that try to create many fake accounts.
    throttle_classes = [RegisterThrottle]

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)

        # If the data is invalid, DRF automatically replies
        # 400 Bad Request with the list of errors.
        serializer.is_valid(raise_exception=True)

        # Saves the user and profile in the database.
        user = serializer.save()

        return Response(
            {
                "message": "HERGUARD account created successfully. Please log in.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                },
            },
            status=status.HTTP_201_CREATED,
        )

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = UserProfile.objects.get(user=request.user)
        serializer = ProfileSerializer(profile)

        return Response(serializer.data)




class IncidentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        incidents = Incident.objects.filter(
            user=request.user
        ).order_by("-created_at")

        serializer = IncidentSerializer(incidents, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = IncidentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        anonymous = serializer.validated_data.get("anonymous", False)

        incident = serializer.save(
            user=None if anonymous else request.user
        )

        return Response(
            {
                "message": "Incident reported successfully.",
                "incident": IncidentSerializer(incident).data,
            },
            status=status.HTTP_201_CREATED,
        )




class TrustedContactView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        contacts = TrustedContact.objects.filter(user=request.user)
        serializer = TrustedContactSerializer(contacts, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = TrustedContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)

        return Response(
            {
                "message": "Trusted contact added successfully.",
                "contact": serializer.data
            },
            status=status.HTTP_201_CREATED
        )

    def put(self, request, pk):
        contact = TrustedContact.objects.get(
            id=pk,
            user=request.user
        )

        serializer = TrustedContactSerializer(
            contact,
            data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, pk):
        contact = TrustedContact.objects.get(
            id=pk,
            user=request.user
        )
        contact.delete()

        return Response({
            "message": "Trusted contact deleted successfully."
        })



class EmergencyAlertView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        alerts = EmergencyAlert.objects.filter(
            user=request.user
        ).order_by("-created_at")

        serializer = EmergencyAlertSerializer(alerts, many=True)

        return Response(serializer.data)

    def post(self, request):
        serializer = EmergencyAlertSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        alert = serializer.save(user=request.user)

        # Create an in-app notification
        Notification.objects.create(
            user=request.user,
            title="Emergency Alert Created",
            message="Your emergency alert has been recorded. Please seek assistance if you are in danger.",
            notification_type="EMERGENCY"
        )

        return Response(
            {
                "message": "Emergency alert recorded successfully.",
                "alert": EmergencyAlertSerializer(alert).data,
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request, pk):
        try:
            alert = EmergencyAlert.objects.get(
                id=pk,
                user=request.user
            )
        except EmergencyAlert.DoesNotExist:
            return Response(
                {"error": "Emergency alert not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        new_status = request.data.get("status")

        if new_status not in ["RESOLVED", "CANCELLED"]:
            return Response(
                {"error": "Invalid emergency status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        alert.status = new_status
        alert.save(update_fields=["status"])

        return Response({
            "message": "Emergency status updated.",
            "status": alert.status
        })





class JourneyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        journeys = Journey.objects.filter(
            user=request.user
        ).order_by("-started_at")

        serializer = JourneySerializer(journeys, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = JourneySerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        journey = serializer.save(user=request.user)

        Notification.objects.create(
            user=request.user,
            title="Journey Started",
            message=(
                f"Your journey to {journey.destination} has started. "
                "Remember to stay alert and keep your trusted contact informed."
            ),
            notification_type="JOURNEY"
        )

        return Response(
            {
                "message": "Journey started successfully.",
                "journey": JourneySerializer(journey).data
            },
            status=status.HTTP_201_CREATED
        )

    def patch(self, request, pk):
        try:
            journey = Journey.objects.get(
                id=pk,
                user=request.user
            )
        except Journey.DoesNotExist:
            return Response(
                {"error": "Journey not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if journey.status != "ACTIVE":
            return Response(
                {"error": "This journey is no longer active."},
                status=status.HTTP_400_BAD_REQUEST
            )

        new_status = request.data.get("status")

        if new_status not in ["COMPLETED", "CANCELLED"]:
            return Response(
                {"error": "Invalid journey status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        journey.status = new_status

        if new_status == "COMPLETED":
            journey.completed_at = timezone.now()

        journey.save()

        Notification.objects.create(
            user=request.user,
            title="Journey Updated",
            message=(
                f"Your journey to {journey.destination} "
                f"has been {new_status.lower()}."
            ),
            notification_type="JOURNEY"
        )

        return Response(
            {
                "message": "Journey updated successfully.",
                "journey": JourneySerializer(journey).data
            },
            status=status.HTTP_200_OK
        )



class SupportResourceView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        resources = SupportResource.objects.filter(
            is_active=True
        ).order_by("category", "title")

        serializer = SupportResourceSerializer(resources, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)


class NotificationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(
            user=request.user
        ).order_by("-created_at")

        serializer = NotificationSerializer(notifications, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        try:
            notification = Notification.objects.get(
                pk=pk,
                user=request.user
            )
        except Notification.DoesNotExist:
            return Response(
                {"error": "Notification not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        notification.is_read = True
        notification.save(update_fields=["is_read"])

        return Response(
            {"message": "Notification marked as read."},
            status=status.HTTP_200_OK
        )



class DonationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        donations = Donation.objects.filter(
            user=request.user
        ).order_by("-created_at")

        serializer = DonationSerializer(donations, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = DonationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        donation = serializer.save(user=request.user)

        try:
            mpesa_response = initiate_stk_push(
                phone=donation.phone,
                amount=donation.amount
            )

            if mpesa_response.get("ResponseCode") != "0":
                donation.status = "FAILED"
                donation.result_description = mpesa_response.get(
                    "ResponseDescription",
                    "Safaricom did not accept the payment request."
                )
                donation.save()

                return Response(
                    {"error": donation.result_description},
                    status=status.HTTP_400_BAD_REQUEST
                )

            donation.checkout_request_id = mpesa_response.get(
                "CheckoutRequestID"
            )
            donation.merchant_request_id = mpesa_response.get(
                "MerchantRequestID", ""
            )
            donation.result_description = mpesa_response.get(
                "CustomerMessage", "STK Push sent."
            )
            donation.save()

            return Response(
                {
                    "message": "Payment prompt sent. Enter your M-Pesa PIN on your phone.",
                    "donation": DonationSerializer(donation).data
                },
                status=status.HTTP_201_CREATED
            )

        except requests.HTTPError as error:
            error_detail = (
                error.response.text
                if error.response is not None
                else str(error)
            )

            print("M-PESA HTTP ERROR:", error_detail)

            donation.status = "FAILED"
            donation.result_description = "M-Pesa request failed."
            donation.save()

            return Response(
                {"error": donation.result_description},
                status=status.HTTP_502_BAD_GATEWAY
            )

        except (requests.RequestException, ValueError, KeyError) as error:
            print("M-PESA ERROR:", repr(error))

            donation.status = "FAILED"
            donation.result_description = "Could not initiate M-Pesa payment."
            donation.save()

            return Response(
                {"error": donation.result_description},
                status=status.HTTP_502_BAD_GATEWAY
            )


@method_decorator(csrf_exempt, name="dispatch")
class MpesaCallbackView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        callback = request.data.get("Body", {}).get(
            "stkCallback", {}
        )

        checkout_id = callback.get("CheckoutRequestID")
        result_code = callback.get("ResultCode")
        result_description = callback.get(
            "ResultDesc", "No payment description received."
        )

        if not checkout_id or result_code is None:
            return Response(
                {"error": "Invalid payment callback."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():
                donation = Donation.objects.select_for_update().get(
                    checkout_request_id=checkout_id
                )

                # Ignore duplicate callbacks for completed transactions.
                if donation.status != "PENDING":
                    return Response({"ResultCode": 0, "ResultDesc": "Already processed."})

                donation.result_description = result_description

                if result_code == 0:
                    metadata = callback.get(
                        "CallbackMetadata", {}
                    ).get("Item", [])

                    details = {
                        item.get("Name"): item.get("Value")
                        for item in metadata
                    }

                    receipt = details.get("MpesaReceiptNumber")

                    if not receipt:
                        return Response(
                            {"error": "Payment receipt was missing."},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    donation.status = "SUCCESSFUL"
                    donation.mpesa_receipt_number = receipt
                else:
                    donation.status = "FAILED"

                donation.save()

        except Donation.DoesNotExist:
            return Response(
                {"error": "Donation record not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response({
            "ResultCode": 0,
            "ResultDesc": "Callback processed successfully."
        })
