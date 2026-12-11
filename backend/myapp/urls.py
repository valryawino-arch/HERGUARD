
from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .routing import WalkingRouteView
from .views import (
    RegisterView,
    ProfileView,
    IncidentView,
    TrustedContactView,
    EmergencyAlertView,
    JourneyView,
    SupportResourceView,
    NotificationView,
    DonationView,
    MpesaCallbackView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", TokenObtainPairView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="refresh"),

    path("profile/", ProfileView.as_view(), name="profile"),
    path("incidents/", IncidentView.as_view(), name="incidents"),

    path("contacts/", TrustedContactView.as_view(), name="contacts"),
    path("contacts/<int:pk>/", TrustedContactView.as_view(), name="contact-detail"),

    path("emergency/", EmergencyAlertView.as_view(), name="emergency"),
    path("emergency/<int:pk>/", EmergencyAlertView.as_view(), name="emergency-detail"),

    path("journeys/", JourneyView.as_view(), name="journeys"),
    path("journeys/<int:pk>/", JourneyView.as_view(), name="journey-detail"),

    path("resources/", SupportResourceView.as_view(), name="resources"),

    path("notifications/", NotificationView.as_view(), name="notifications"),
    path("notifications/<int:pk>/", NotificationView.as_view(), name="notification-detail"),

    path("donations/", DonationView.as_view(), name="donations"),
    path("donations/callback/", MpesaCallbackView.as_view(), name="mpesa-callback"),
    path("route/", WalkingRouteView.as_view(), name="walking-route"),
]
