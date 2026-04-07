import json
import os
import time
import boto3

s3_client = boto3.client('s3')
BUCKET_NAME = os.environ['BUCKET_NAME']

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Content-Type': 'application/json',
}


def handler(event, context):
    try:
        space_id = event['pathParameters']['spaceId']
        timestamp = int(time.time())
        photo_key = f'spaces/{space_id}/{timestamp}.jpg'

        upload_url = s3_client.generate_presigned_url(
            'put_object',
            Params={
                'Bucket': BUCKET_NAME,
                'Key': photo_key,
                'ContentType': 'image/jpeg',
            },
            ExpiresIn=300,  # 5 minutes
        )

        return {
            'statusCode': 200,
            'headers': CORS_HEADERS,
            'body': json.dumps({
                'uploadUrl': upload_url,
                'photoKey': photo_key,
            }),
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': str(e)}),
        }
