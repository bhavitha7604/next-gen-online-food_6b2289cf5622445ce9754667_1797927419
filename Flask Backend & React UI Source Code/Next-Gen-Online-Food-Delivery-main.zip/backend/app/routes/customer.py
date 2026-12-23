
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from app.dynamodb_service import get_table
from botocore.exceptions import ClientError
from boto3.dynamodb.conditions import Attr
from decimal import Decimal
from datetime import datetime, timezone
import uuid

# Customer Blueprint
customer_bp = Blueprint("customer", __name__)


# FORMAT ORDER FOR JSON RESPONSE
def format_order(order):
    """Convert DynamoDB Decimal values into JSON-compatible numbers."""

    return {
        "order_id": order.get("order_id", ""),
        "user_id": order.get("user_id", ""),
        "restaurant_id": order.get("restaurant_id", ""),
        "restaurant_name": order.get("restaurant_name", ""),

        "items": [
            {
                "item_id": item.get("item_id", ""),
                "name": item.get("name", ""),
                "price": float(item.get("price", 0)),
                "quantity": int(item.get("quantity", 0)),
                "subtotal": float(item.get("subtotal", 0))
            }
            for item in order.get("items", [])
        ],

        "total_amount": float(order.get("total_amount", 0)),
        "status": order.get("status", "Pending"),

        # Delivery tracking information
        "delivery_status": order.get(
            "delivery_status", "Not Assigned"
        ),
        "delivery_partner_id": order.get(
            "delivery_partner_id", ""
        ),

        "created_at": order.get("created_at", "")
    }


# GET ALL RESTAURANTS
@customer_bp.route("/restaurants", methods=["GET"])
def get_restaurants():
    try:
        table = get_table("Restaurants")

        response = table.scan()
        restaurants = response.get("Items", [])

        while "LastEvaluatedKey" in response:
            response = table.scan(
                ExclusiveStartKey=response["LastEvaluatedKey"]
            )
            restaurants.extend(response.get("Items", []))

        restaurant_list = [
            {
                "restaurant_id": restaurant["restaurant_id"],
                "name": restaurant.get("name", ""),
                "cuisine": restaurant.get("cuisine", ""),
                "rating": float(restaurant.get("rating", 0))
            }
            for restaurant in restaurants
        ]

        return jsonify({
            "restaurants": restaurant_list
        }), 200

    except ClientError as error:
        return jsonify({
            "message": "Failed to retrieve restaurants",
            "error": error.response["Error"]["Message"]
        }), 500


# GET RESTAURANT MENU
@customer_bp.route(
    "/restaurants/<restaurant_id>/menu",
    methods=["GET"]
)
def get_menu(restaurant_id):
    try:
        restaurants_table = get_table("Restaurants")

        restaurant_response = restaurants_table.get_item(
            Key={"restaurant_id": restaurant_id}
        )

        restaurant = restaurant_response.get("Item")

        if not restaurant:
            return jsonify({
                "message": "Restaurant not found"
            }), 404

        menus_table = get_table("Menus")

        response = menus_table.query(
            KeyConditionExpression="restaurant_id = :rid",
            ExpressionAttributeValues={
                ":rid": restaurant_id
            }
        )

        menu_items = response.get("Items", [])

        menu_list = [
            {
                "item_id": item["item_id"],
                "name": item["name"],
                "price": float(item["price"])
            }
            for item in menu_items
        ]

        return jsonify({
            "restaurant_id": restaurant_id,
            "menu": menu_list
        }), 200

    except ClientError as error:
        return jsonify({
            "message": "Failed to retrieve restaurant menu",
            "error": error.response["Error"]["Message"]
        }), 500


# CUSTOMER DASHBOARD
@customer_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def customer_dashboard():

    claims = get_jwt()

    if claims.get("role") != "customer":
        return jsonify({
            "message": "Access denied"
        }), 403

    return jsonify({
        "message": "Welcome to the Customer Dashboard"
    }), 200


# PLACE ORDER
@customer_bp.route("/orders", methods=["POST"])
@jwt_required()
def place_order():

    claims = get_jwt()

    if claims.get("role") != "customer":
        return jsonify({
            "message": "Only customers can place orders"
        }), 403

    data = request.get_json(silent=True) or {}

    restaurant_id = data.get("restaurant_id")
    requested_items = data.get("items")

    if (
        not restaurant_id
        or not isinstance(requested_items, list)
        or not requested_items
    ):
        return jsonify({
            "message": "Restaurant and cart items are required"
        }), 400

    try:
        restaurant_response = get_table("Restaurants").get_item(
            Key={"restaurant_id": restaurant_id}
        )

        restaurant = restaurant_response.get("Item")

        if not restaurant:
            return jsonify({
                "message": "Restaurant not found"
            }), 404

        menus_table = get_table("Menus")

        verified_items = []
        total_amount = Decimal("0")

        for requested_item in requested_items:

            if not isinstance(requested_item, dict):
                return jsonify({
                    "message": "Invalid cart item"
                }), 400

            item_id = requested_item.get("item_id")
            quantity = requested_item.get("quantity")

            if (
                not item_id
                or isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity < 1
                or quantity > 50
            ):
                return jsonify({
                    "message": (
                        "Each item must have a valid item ID "
                        "and quantity between 1 and 50"
                    )
                }), 400

            menu_response = menus_table.get_item(
                Key={
                    "restaurant_id": restaurant_id,
                    "item_id": item_id
                }
            )

            menu_item = menu_response.get("Item")

            if not menu_item:
                return jsonify({
                    "message": (
                        f"Menu item {item_id} is not available"
                    )
                }), 400

            price = Decimal(str(menu_item["price"]))
            subtotal = price * quantity

            total_amount += subtotal

            verified_items.append({
                "item_id": item_id,
                "name": menu_item["name"],
                "price": price,
                "quantity": quantity,
                "subtotal": subtotal
            })

        order_id = str(uuid.uuid4())

        order = {
            "order_id": order_id,
            "user_id": str(get_jwt_identity()),
            "restaurant_id": restaurant_id,
            "restaurant_name": restaurant.get("name", ""),
            "items": verified_items,
            "total_amount": total_amount,
            "status": "Pending",
            "delivery_status": "Not Assigned",
            "delivery_partner_id": "",
            "created_at": datetime.now(
                timezone.utc
            ).isoformat()
        }

        get_table("Orders").put_item(
            Item=order,
            ConditionExpression="attribute_not_exists(order_id)"
        )

        return jsonify({
            "message": "Order placed successfully",
            "order": format_order(order)
        }), 201

    except ClientError as error:
        return jsonify({
            "message": "Failed to place order",
            "error": error.response["Error"]["Message"]
        }), 500


# GET ALL ORDERS FOR THE LOGGED-IN CUSTOMER
@customer_bp.route("/orders", methods=["GET"])
@jwt_required()
def get_customer_orders():

    claims = get_jwt()

    if claims.get("role") != "customer":
        return jsonify({
            "message": "Only customers can view their orders"
        }), 403

    try:
        customer_id = str(get_jwt_identity())

        table = get_table("Orders")

        response = table.scan(
            FilterExpression=Attr("user_id").eq(customer_id)
        )

        orders = response.get("Items", [])

        # Handle DynamoDB pagination
        while "LastEvaluatedKey" in response:
            response = table.scan(
                FilterExpression=Attr("user_id").eq(customer_id),
                ExclusiveStartKey=response["LastEvaluatedKey"]
            )

            orders.extend(response.get("Items", []))

        # Newest orders first
        orders.sort(
            key=lambda order: order.get("created_at", ""),
            reverse=True
        )

        return jsonify({
            "message": "Customer orders retrieved successfully",
            "orders": [
                format_order(order)
                for order in orders
            ]
        }), 200

    except ClientError as error:
        return jsonify({
            "message": "Failed to retrieve customer orders",
            "error": error.response["Error"]["Message"]
        }), 500
