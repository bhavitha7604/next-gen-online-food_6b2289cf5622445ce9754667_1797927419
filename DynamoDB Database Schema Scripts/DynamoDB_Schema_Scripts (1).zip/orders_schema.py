"""Orders table fields (only order_id is a DynamoDB key)."""
ORDER_FIELDS = {
    "order_id": "String (partition key)",
    "customer_id": "String",
    "restaurant_id": "String",
    "items": "List of item maps",
    "total_amount": "Number",
    "payment_status": "String",
    "order_status": "String",
    "delivery_address": "String",
    "created_at": "ISO-8601 timestamp",
}
