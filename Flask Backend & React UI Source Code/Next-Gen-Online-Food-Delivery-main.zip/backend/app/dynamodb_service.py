
import boto3
from flask import current_app
from botocore.exceptions import ClientError


def get_dynamodb():
    """Create a DynamoDB resource using the configured AWS region."""
    return boto3.resource(
        "dynamodb",
        region_name=current_app.config["AWS_REGION"]
    )


def get_table(table_name):
    """Return a DynamoDB table."""
    dynamodb = get_dynamodb()
    return dynamodb.Table(table_name)


def test_dynamodb_connection():
    """Check whether all five DynamoDB tables are accessible."""
    dynamodb = get_dynamodb()

    table_names = [
        current_app.config["USERS_TABLE"],
        current_app.config["RESTAURANTS_TABLE"],
        current_app.config["MENUS_TABLE"],
        current_app.config["ORDERS_TABLE"],
        current_app.config["DELIVERY_TABLE"]
    ]

    try:
        for name in table_names:
            table = dynamodb.Table(name)
            table.load()

        return {
            "status": "success",
            "message": "All five DynamoDB tables are accessible",
            "tables": table_names
        }

    except ClientError as error:
        return {
            "status": "error",
            "message": str(error)
        }
