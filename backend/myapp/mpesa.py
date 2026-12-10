
import base64
import requests

from datetime import datetime
from zoneinfo import ZoneInfo

from django.conf import settings


def get_mpesa_access_token():
    environment = settings.MPESA_ENVIRONMENT

    if environment == "production":
        url = "https://api.safaricom.co.ke/oauth/v1/generate"
    else:
        url = "https://sandbox.safaricom.co.ke/oauth/v1/generate"

    if not settings.MPESA_CONSUMER_KEY or not settings.MPESA_CONSUMER_SECRET:
        raise ValueError("M-Pesa API credentials are missing.")

    response = requests.get(
        url,
        auth=(
            settings.MPESA_CONSUMER_KEY,
            settings.MPESA_CONSUMER_SECRET
        ),
        params={"grant_type": "client_credentials"},
        timeout=30
    )

    response.raise_for_status()
    return response.json()["access_token"]


def initiate_stk_push(phone, amount, account_reference="HERGUARD"):
    if not all([
        settings.MPESA_SHORTCODE,
        settings.MPESA_PASSKEY,
        settings.MPESA_CALLBACK_URL
    ]):
        raise ValueError("M-Pesa payment settings are incomplete.")

    token = get_mpesa_access_token()

    timestamp = datetime.now(
        ZoneInfo("Africa/Nairobi")
    ).strftime("%Y%m%d%H%M%S")

    password_string = (
        str(settings.MPESA_SHORTCODE)
        + str(settings.MPESA_PASSKEY)
        + timestamp
    )

    password = base64.b64encode(
        password_string.encode()
    ).decode()

    environment = settings.MPESA_ENVIRONMENT

    if environment == "production":
        url = "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
    else:
        url = "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": phone,
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": phone,
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": account_reference,
        "TransactionDesc": "HERGUARD Donation"
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30
    )

    response.raise_for_status()
    return response.json()
