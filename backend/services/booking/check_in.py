import json
import os
from datetime import datetime, timezone, timedelta

import boto3

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["TABLE_NAME"])


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Content-Type": "application/json",
}


def handler(event, context):
    try:
        path_params = event.get("pathParameters") or {}
        booking_id = path_params.get("bookingId", "")

        if not booking_id:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "bookingId  is required"}),
            }

        response = table.get_item(Key={"bookingId": booking_id})
        item = response.get("Item")

        if not item:
            return {
                "statusCode": 404,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "Can not find the booking"}),
            }

        if item["status"] != "confirmed":
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "Booking is not confirmed"}),
            }

        if item.get("checkedIn"):
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "Booking is already checked in"}),
            }

        # TIME CHECK: Set SKIP_TIME_CHECK=true in env vars to disable this during testing.
        # In production, check-in is only allowed within 5 minutes after the booking start time.
        skip_time_check = os.environ.get("SKIP_TIME_CHECK", "false") == "true"
        if not skip_time_check:
            now = datetime.now(timezone.utc)
            start_time = datetime.fromisoformat(item.get("startTime")).replace(tzinfo=timezone.utc)

            if now < start_time:
                return {
                    "statusCode": 400,
                    "headers": CORS_HEADERS,
                    "body": json.dumps({"error": "Booking has not started yet"}),
                }
            if now > start_time + timedelta(minutes=5):
                return {
                    "statusCode": 400,
                    "headers": CORS_HEADERS,
                    "body": json.dumps({"error": "Check-in window has expired (must check in within 5 minutes of start time)"}),
                }

        table.update_item(
            Key={"bookingId": booking_id},
            UpdateExpression="SET checkedIn = :c",
            ExpressionAttributeValues={":c": True},
        )
        item["checkedIn"] = True

        return {
            "statusCode": 200,
            "headers": CORS_HEADERS,
            "body": json.dumps({"booking": item}),
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": str(e)}),
        }
