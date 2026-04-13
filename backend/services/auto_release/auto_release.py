import json
import os
from datetime import datetime, timezone, timedelta
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["TABLE_NAME"])

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Content-Type": "application/json",
}


def parse_time(time_str):
    try:
        t = datetime.fromisoformat(time_str.replace("Z", "+00:00"))
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        return t
    except (ValueError, AttributeError):
        return None


def handler(event, context):
    """
    Auto-release bookings in two cases:
    1. No-show: booking start_time + 5 min passed, user never checked in
    2. Expired: booking end_time passed, session is over
    """
    try:
        now = datetime.now(timezone.utc)
        now_iso = now.isoformat()

        response = table.scan(
            FilterExpression=Attr("status").eq("confirmed")
        )
        bookings = response.get("Items", [])

        released_noshow = []
        released_expired = []

        for b in bookings:
            booking_id = b.get("bookingId")
            start_time = parse_time(b.get("startTime"))
            end_time = parse_time(b.get("endTime"))
            checked_in = b.get("checkedIn", False)

            if not start_time or not end_time:
                continue

            # Case 1: No-show — 5 min after start, not checked in
            if not checked_in and now > start_time + timedelta(minutes=5):
                table.update_item(
                    Key={"bookingId": booking_id},
                    UpdateExpression="SET #s = :s, statusHistory = list_append(if_not_exists(statusHistory, :empty), :h)",
                    ExpressionAttributeNames={"#s": "status"},
                    ExpressionAttributeValues={
                        ":s": "released",
                        ":h": [{"status": "released", "reason": "no_show", "at": now_iso}],
                        ":empty": [],
                    },
                )
                released_noshow.append(booking_id)

            # Case 2: Expired — end time passed, checked in but session over
            elif checked_in and now > end_time:
                table.update_item(
                    Key={"bookingId": booking_id},
                    UpdateExpression="SET #s = :s, statusHistory = list_append(if_not_exists(statusHistory, :empty), :h)",
                    ExpressionAttributeNames={"#s": "status"},
                    ExpressionAttributeValues={
                        ":s": "completed",
                        ":h": [{"status": "completed", "reason": "expired", "at": now_iso}],
                        ":empty": [],
                    },
                )
                released_expired.append(booking_id)

        print(f"Released {len(released_noshow)} no-show bookings: {released_noshow}")
        print(f"Completed {len(released_expired)} expired bookings: {released_expired}")

        return {
            "statusCode": 200,
            "body": json.dumps({
                "released_noshow": len(released_noshow),
                "completed_expired": len(released_expired),
            }),
        }

    except Exception as e:
        print(f"Error in auto_release: {e}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)}),
        }
