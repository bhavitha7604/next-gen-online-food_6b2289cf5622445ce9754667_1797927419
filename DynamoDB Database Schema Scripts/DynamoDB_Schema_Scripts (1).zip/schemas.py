"""DynamoDB key definitions matching the five tables shown in the AWS console.

Users:       user_id (partition key)
Restaurants: restaurant_id (partition key)
Menus:       restaurant_id (partition key), item_id (sort key)
Orders:      order_id (partition key)
Delivery:    delivery_id (partition key)

DynamoDB is schemaless for non-key attributes. The attribute lists below
therefore define key attributes only; other fields can be stored per item.
"""
TABLE_DEFINITIONS = {
    "Users": {
        "AttributeDefinitions": [{"AttributeName": "user_id", "AttributeType": "S"}],
        "KeySchema": [{"AttributeName": "user_id", "KeyType": "HASH"}],
    },
    "Restaurants": {
        "AttributeDefinitions": [{"AttributeName": "restaurant_id", "AttributeType": "S"}],
        "KeySchema": [{"AttributeName": "restaurant_id", "KeyType": "HASH"}],
    },
    "Menus": {
        "AttributeDefinitions": [
            {"AttributeName": "restaurant_id", "AttributeType": "S"},
            {"AttributeName": "item_id", "AttributeType": "S"},
        ],
        "KeySchema": [
            {"AttributeName": "restaurant_id", "KeyType": "HASH"},
            {"AttributeName": "item_id", "KeyType": "RANGE"},
        ],
    },
    "Orders": {
        "AttributeDefinitions": [{"AttributeName": "order_id", "AttributeType": "S"}],
        "KeySchema": [{"AttributeName": "order_id", "KeyType": "HASH"}],
    },
    "Delivery": {
        "AttributeDefinitions": [{"AttributeName": "delivery_id", "AttributeType": "S"}],
        "KeySchema": [{"AttributeName": "delivery_id", "KeyType": "HASH"}],
    },
}
