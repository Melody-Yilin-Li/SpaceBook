import json
import os
import boto3
from boto3.dynamodb.conditions import Key, Attr
from decimal import Decimal

dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(os.environ['TABLE_NAME'])

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Content-Type': 'application/json',
}


def decimal_default(obj):
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    raise TypeError


def handler(event, context):
    try:
        params = event.get('queryStringParameters') or {}
        space_type = params.get('type', '')
        search = params.get('search', '').lower()

        if space_type:
            # Query using TypeIndex GSI
            query_params = {
                'IndexName': 'TypeIndex',
                'KeyConditionExpression': Key('type').eq(space_type),
            }
            if search:
                query_params['FilterExpression'] = Attr('name').contains(search)
            resp = table.query(**query_params)
        elif search:
            # Scan with filter
            resp = table.scan(
                FilterExpression=Attr('name').contains(search),
            )
        else:
            # Full scan
            resp = table.scan()

        items = resp.get('Items', [])

        return {
            'statusCode': 200,
            'headers': CORS_HEADERS,
            'body': json.dumps({'spaces': items}, default=decimal_default),
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': str(e)}),
        }
