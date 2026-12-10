
import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import IntegrityError, transaction
from rest_framework import serializers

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


# Kenyan mobile number validation
PHONE_PATTERN = re.compile(r"^(?:\+?254|0)([17]\d{8})$")


class RegistrationSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=150)
    phone = serializers.CharField(max_length=20)
    county = serializers.CharField(max_length=100)

    password = serializers.CharField(
        write_only=True,
        validators=[validate_password]
    )

    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            "full_name",
            "email",
            "phone",
            "county",
            "password",
            "confirm_password",
        ]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value.lower()

    def validate_phone(self, value):
        cleaned = re.sub(r"[\s\-]", "", value)
        match = PHONE_PATTERN.match(cleaned)

        if not match:
            raise serializers.ValidationError(
                "Enter a valid Kenyan mobile number."
            )

        return "254" + match.group(1)

    def validate(self, data):
        if data["password"] != data["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })
        return data

    def create(self, validated_data):
        validated_data.pop("confirm_password")

        full_name = validated_data.pop("full_name")
        phone = validated_data.pop("phone")
        county = validated_data.pop("county")
        email = validated_data.pop("email")
        password = validated_data.pop("password")

        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    username=email,
                    email=email,
                    password=password,
                )

                UserProfile.objects.create(
                    user=user,
                    full_name=full_name,
                    phone=phone,
                    county=county,
                )
        except IntegrityError:
            raise serializers.ValidationError({
                "email": "An account with this email already exists."
            })

        return user


class ProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    class Meta:
        model = UserProfile
        fields = ["full_name", "email", "phone", "county"]


class IncidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Incident
        fields = [
            "id", "category", "location", "date",
            "time", "description", "anonymous", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class TrustedContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrustedContact
        fields = [
            "id", "name", "phone", "relationship", "created_at"
        ]
        read_only_fields = ["id", "created_at"]


class EmergencyAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyAlert
        fields = [
            "id", "latitude", "longitude",
            "location_description", "status", "created_at"
        ]
        read_only_fields = ["id", "status", "created_at"]



class JourneySerializer(serializers.ModelSerializer):
    trusted_contact = serializers.PrimaryKeyRelatedField(
        queryset=TrustedContact.objects.none(),
        required=True
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["trusted_contact"].queryset = (
                TrustedContact.objects.filter(user=request.user)
            )

    class Meta:
        model = Journey
        fields = [
            "id",
            "trusted_contact",
            "start_location",
            "destination",
            "start_latitude",
            "start_longitude",
            "status",
            "started_at",
            "completed_at"
        ]

        read_only_fields = [
            "id",
            "status",
            "started_at",
            "completed_at"
        ]


class SupportResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportResource
        fields = [
            "id",
            "title",
            "category",
            "description",
            "phone",
            "website",
            "location",
            "created_at",
        ]

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "title",
            "message",
            "notification_type",
            "is_read",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class DonationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Donation
        fields = [
            "id",
            "amount",
            "phone",
            "status",
            "mpesa_receipt_number",
            "result_description",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "mpesa_receipt_number",
            "result_description",
            "created_at",
        ]

    def validate_amount(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "The minimum donation is KSh 1."
            )

        if value != value.to_integral_value():
            raise serializers.ValidationError(
                "Enter a whole-number amount."
            )

        return value

    def validate_phone(self, value):
        import re

        cleaned = re.sub(r"[\s\-]", "", value)

        if cleaned.startswith("0") and len(cleaned) == 10:
            cleaned = "254" + cleaned[1:]

        if not re.fullmatch(r"254[17]\d{8}", cleaned):
            raise serializers.ValidationError(
                "Enter a valid Kenyan phone number, e.g. 254712345678."
            )

        return cleaned
