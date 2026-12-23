"""Create the five DynamoDB tables used by the food delivery application."""
import boto3
from botocore.exceptions import ClientError
from schemas import TABLE_DEFINITIONS

REGION = "ap-southeast-2"  # Change if your DynamoDB tables are in another region.

def main():
    dynamodb = boto3.client("dynamodb", region_name=REGION)
    existing = set(dynamodb.list_tables().get("TableNames", []))

    for table_name, definition in TABLE_DEFINITIONS.items():
        if table_name in existing:
            print(f"SKIP: {table_name} already exists")
            continue
        try:
            response = dynamodb.create_table(
                TableName=table_name,
                AttributeDefinitions=definition["AttributeDefinitions"],
                KeySchema=definition["KeySchema"],
                BillingMode="PAY_PER_REQUEST",
            )
            print(f"CREATING: {table_name}")
            waiter = dynamodb.get_waiter("table_exists")
            waiter.wait(TableName=table_name)
            print(f"READY: {table_name}")
        except ClientError as exc:
            print(f"ERROR creating {table_name}: {exc}")
            raise

if __name__ == "__main__":
    main()
