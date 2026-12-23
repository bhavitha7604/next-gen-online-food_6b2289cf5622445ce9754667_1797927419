"""Delivery table fields (only delivery_id is a DynamoDB key)."""
DELIVERY_FIELDS = {
    "delivery_id": "String (partition key)",
    "order_id": "String",
    "delivery_partner_id": "String",
    "pickup_location": "String",
    "dropoff_location": "String",
    "delivery_status": "String",
    "updated_at": "ISO-8601 timestamp",
}
