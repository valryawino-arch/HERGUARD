from django.contrib import admin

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

admin.site.register(UserProfile)
admin.site.register(Incident)
admin.site.register(TrustedContact)
admin.site.register(EmergencyAlert)
admin.site.register(Journey)
admin.site.register(SupportResource)
admin.site.register(Notification)
admin.site.register(Donation)