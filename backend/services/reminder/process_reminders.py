import json
import os
from datetime import datetime, timezone, timedelta

# Fallback for local testing if not set
if "TABLE_NAME" not in os.environ:
    os.environ["TABLE_NAME"] = "SpaceBook-Bookings"

import boto3
from boto3.dynamodb.conditions import Attr

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["TABLE_NAME"])

def parse_time(time_str):
    try:
        t = datetime.fromisoformat(time_str.replace('Z', '+00:00'))
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        return t
    except ValueError:
        return None

def handler(event, context):
    try:
        now = datetime.now(timezone.utc)
        check_window_end = now + timedelta(minutes=10)
        
        # Scan for confirmed bookings
        # Note: In a large production app, a Global Secondary Index (GSI) based on status/time would be more efficient than a table scan.
        response = table.scan(
            FilterExpression=Attr("status").eq("confirmed")
        )
        
        bookings = response.get("Items", [])
        
        print(f"Scanning {len(bookings)} confirmed bookings...")
        upcoming_bookings = []
        
        for b in bookings:
            start_time = parse_time(b.get("startTime"))
            if not start_time:
                continue
                
            # Check if booking starts in the next 10 minutes (and hasn't already started)
            if now <= start_time <= check_window_end:
                upcoming_bookings.append(b)
                
        print(f"Found {len(upcoming_bookings)} bookings starting within 10 minutes:")
        for ub in upcoming_bookings:
            print(json.dumps(ub, default=str))

        return {
            "statusCode": 200,
            "body": json.dumps({"processed_count": len(upcoming_bookings)})
        }

    except Exception as e:
        print(f"Error processing reminders: {e}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)}),
        }

# For local testing
if __name__ == "__main__":
    print("Running local test...")
    handler({}, None)
