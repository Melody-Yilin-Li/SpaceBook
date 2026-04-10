import json
import os
import uuid
from datetime import datetime, timezone

import boto3
from boto3.dynamodb.conditions import Attr, Key

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["TABLE_NAME"])

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Content-Type": "application/json",
}


def handler(event, context):
    try:
        body = json.loads(event.get("body", "{}"))
        user_id = body.get("userId", "").strip()
        space_id = body.get("spaceId", "").strip()
        space_name = body.get("spaceName", "")
        start_time = body.get("startTime")
        end_time = body.get("endTime")
        notes = body.get("notes", "")

        if not user_id or not space_id or not start_time or not end_time:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps(
                    {"error": "userId, spaceId, startTime and endTime are required"}
                ),
            }

        # TIME CHECK: Set SKIP_TIME_CHECK=true in env vars to disable this during testing.
        # In production, this prevents users from booking past time slots.
        skip_time_check = os.environ.get("SKIP_TIME_CHECK", "false") == "true"
        if not skip_time_check:
            now = datetime.now(timezone.utc).isoformat()
            if start_time < now:
                return {
                    "statusCode": 400,
                    "headers": CORS_HEADERS,
                    "body": json.dumps({"error": "Cannot book a time slot in the past"}),
                }

        response = table.query(
            IndexName="SpaceIndex",
            KeyConditionExpression=Key("spaceId").eq(space_id),
            FilterExpression=Attr("status").eq("confirmed"),
        )

        existing_bookings = response.get("Items", [])
        for booking in existing_bookings:
            if booking["startTime"] < end_time and booking["endTime"] > start_time:
                return {
                    "statusCode": 409,
                    "headers": CORS_HEADERS,
                    "body": json.dumps(
                        {"error": "Conflict: the time slot has been booked."}
                    ),
                }

        booking_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        item = {
            "bookingId": booking_id,
            "userId": user_id,
            "spaceId": space_id,
            "spaceName": space_name,
            "startTime": start_time,
            "endTime": end_time,
            "status": "confirmed",
            "notes": notes,
            "createdAt": now,
        }

        table.put_item(Item=item)

        return {
            "statusCode": 201,
            "headers": CORS_HEADERS,
            "body": json.dumps(item),
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": str(e)}),
        }
