"""Insert optional demonstration records into the five DynamoDB tables."""
import boto3
from datetime import datetime, timezone
from botocore.exceptions import ClientError

REGION = "ap-southeast-2"  # Keep this aligned with create_tables.py.

def main():
    db = boto3.resource("dynamodb", region_name=REGION)
    now = datetime.now(timezone.utc).isoformat()

    examples = {
        "Users": [{
            "user_id": "user-demo-001", "name": "Demo Customer",
            "email": "customer@example.com", "password_hash": "REPLACE_WITH_HASH",
            "role": "customer", "created_at": now
        }],
        "Restaurants": [{
            "restaurant_id": "restaurant-demo-001", "owner_id": "user-demo-001",
            "name": "Demo Restaurant", "address": "Sample address",
            "cuisine": "Indian", "is_active": True, "created_at": now
        }],
        "Menus": [{
            "restaurant_id": "restaurant-demo-001", "item_id": "item-demo-001",
            "item_name": "Veg Biryani", "description": "Sample menu item",
            "price": 180, "category": "Main course", "available": True
        }],
        "Orders": [{
            "order_id": "order-demo-001", "customer_id": "user-demo-001",
            "restaurant_id": "restaurant-demo-001",
            "items": [{"item_id": "item-demo-001", "quantity": 1}],
            "total_amount": 180, "payment_status": "pending",
            "order_status": "placed", "delivery_address": "Sample address",
            "created_at": now
        }],
        "Delivery": [{
            "delivery_id": "delivery-demo-001", "order_id": "order-demo-001",
            "delivery_partner_id": "partner-demo-001",
            "pickup_location": "Demo Restaurant", "dropoff_location": "Sample address",
            "delivery_status": "assigned", "updated_at": now
        }],
    }

    for table_name, items in examples.items():
        table = db.Table(table_name)
        for item in items:
            try:
                table.put_item(Item=item, ConditionExpression="attribute_not_exists(#pk)",
                               ExpressionAttributeNames={"#pk": {
                                   "Users": "user_id", "Restaurants": "restaurant_id",
                                   "Menus": "item_id", "Orders": "order_id",
                                   "Delivery": "delivery_id"
                               }[table_name]})
                print(f"Inserted sample item into {table_name}")
            except ClientError as exc:
                if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                    print(f"Skipped existing sample item in {table_name}")
                else:
                    raise

if __name__ == "__main__":
    main()
