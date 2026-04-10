import json
import os
import uuid
from datetime import datetime, timezone

import boto3
 from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb")
review_table = dynamodb.Table(os.environ["TABLE_NAME"])
booking_table = dynamodb.Table(os.environ["BOOKING_TABLE_NAME"])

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
        booking_id = body.get("bookingId", "")

        if not user_id or not space_id or not booking_id:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps(
                    {"error": "userId, spaceId,and bookingId are required"}
                ),
            }
        
        existing = review_table.query(              
            IndexName='BookingIndex',           
            KeyConditionExpression=Key('bookingId').eq(booking_id)
        )                                                                                                                                                                                                         
        if existing.get('Items'):
            return {                                                                                                                                                                                              
                'statusCode': 409,                  
                'headers': CORS_HEADERS,        
                'body': json.dumps({'error': 'You have already reviewed this booking'}),
            }  

        response = booking_table.get_item(Key={"bookingId": booking_id})
        booking = response.get("Item")
        if not booking:
            return {
                "statusCode": 404,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "can not find the booking"}),
            }

        if booking.get("userId") != user_id:
            return {
                "statusCode": 403,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "This booking does not belong to you"}),
            }

        checkedIn = booking.get("checkedIn")

        if not checkedIn:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps(
                    {"error": "reviews can only be written after being confirmed"}
                ),
            }

        review_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        rating = body.get("rating", 0)
        comment = body.get("comment", "")

        if not isinstance(rating, int) or rating < 1 or rating > 5:
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps(
                    {"error": "rating must be an integer between 1 and 5"}
                ),
            }

        item = {
            "reviewId": review_id,
            "bookingId": booking_id,
            "userId": user_id,
            "spaceId": space_id,
            "spaceName": space_name,
            "rating": rating,
            "comment": comment,
            "createdAt": now,
        }

        review_table.put_item(Item=item)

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
