"""Users table fields (only user_id is a DynamoDB key)."""
USER_FIELDS = {
    "user_id": "String (partition key)",
    "name": "String",
    "email": "String",
    "password_hash": "String",
    "role": "String: admin/customer/restaurant/delivery",
    "phone": "String",
    "address": "String",
    "created_at": "ISO-8601 timestamp",
}
