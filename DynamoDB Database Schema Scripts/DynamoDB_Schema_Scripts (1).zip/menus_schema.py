"""Menus table fields. Composite key: restaurant_id + item_id."""
MENU_FIELDS = {
    "restaurant_id": "String (partition key)",
    "item_id": "String (sort key)",
    "item_name": "String",
    "description": "String",
    "price": "Number",
    "category": "String",
    "available": "Boolean",
}
