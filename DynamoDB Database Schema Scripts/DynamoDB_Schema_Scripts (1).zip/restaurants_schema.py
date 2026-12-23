"""Restaurants table fields (only restaurant_id is a DynamoDB key)."""
RESTAURANT_FIELDS = {
    "restaurant_id": "String (partition key)",
    "owner_id": "String",
    "name": "String",
    "description": "String",
    "address": "String",
    "cuisine": "String",
    "is_active": "Boolean",
    "created_at": "ISO-8601 timestamp",
}
