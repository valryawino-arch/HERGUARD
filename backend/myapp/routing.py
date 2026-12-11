import os

import requests
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

ORS_URL = "https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson"

# Rough box around Nairobi, so the feature stays Nairobi-only.
NAIROBI = {"min_lat": -1.45, "max_lat": -1.16, "min_lng": 36.65, "max_lng": 37.10}


def read_point(value):
    """Turn [lat, lng] into numbers, and check it's inside Nairobi."""
    try:
        lat, lng = float(value[0]), float(value[1])
    except (TypeError, ValueError, IndexError):
        return None
    inside = (
        NAIROBI["min_lat"] <= lat <= NAIROBI["max_lat"]
        and NAIROBI["min_lng"] <= lng <= NAIROBI["max_lng"]
    )
    return (lat, lng) if inside else None


class RouteThrottle(UserRateThrottle):
    scope = "route"


class WalkingRouteView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [RouteThrottle]

    def post(self, request):
        start = read_point(request.data.get("start"))
        end = read_point(request.data.get("end"))
        if not start or not end:
            return Response(
                {"detail": "Choose a start and an end point inside Nairobi."},
                status=400,
            )

        key = os.getenv("ORS_API_KEY")
        if not key:
            return Response({"detail": "Routing is not set up yet."}, status=503)

        try:
            reply = requests.post(
                ORS_URL,
                # OpenRouteService expects [longitude, latitude]
                json={"coordinates": [[start[1], start[0]], [end[1], end[0]]]},
                headers={"Authorization": key},
                timeout=20,
            )
        except requests.RequestException:
            return Response(
                {"detail": "The routing service can't be reached. Try again."},
                status=502,
            )

        if reply.status_code == 429:
            return Response(
                {"detail": "Too many route requests today. Try again later."},
                status=503,
            )
        if not reply.ok:
            return Response(
                {"detail": "No walking route was found between these points."},
                status=502,
            )

        try:
            feature = reply.json()["features"][0]
            summary = feature["properties"].get("summary", {})
            # Convert back to [latitude, longitude] for Leaflet.
            path = [[lat, lng] for lng, lat in feature["geometry"]["coordinates"]]
        except (KeyError, IndexError, ValueError):
            return Response({"detail": "Unexpected reply from the routing service."}, status=502)

        return Response({
            "distance_m": round(summary.get("distance", 0)),
            "duration_s": round(summary.get("duration", 0)),
            "path": path,
        })