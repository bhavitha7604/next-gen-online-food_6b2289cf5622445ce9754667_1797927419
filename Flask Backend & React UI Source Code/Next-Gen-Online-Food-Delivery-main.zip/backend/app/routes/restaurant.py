
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.dynamodb_service import get_table
from botocore.exceptions import ClientError
from boto3.dynamodb.conditions import Attr
from decimal import Decimal, InvalidOperation
import uuid

restaurant_bp = Blueprint("restaurant", __name__)


def get_restaurant_id():
    return get_jwt().get("sub")


def has_restaurant_access():
    return get_jwt().get("role") == "restaurant"


def format_order(order):
    return {
        "order_id": order["order_id"],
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
        "created_at": order.get("created_at", "")
    }


@restaurant_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def restaurant_dashboard():
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    return jsonify({
        "message": "Welcome to the Restaurant Dashboard",
        "restaurant_id": get_restaurant_id()
    }), 200


# CREATE: Add a menu item
@restaurant_bp.route("/menu", methods=["POST"])
@jwt_required()
def add_menu_item():
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json() or {}
    item_name = data.get("name", "").strip()

    try:
        price = Decimal(str(data.get("price")))

        if not item_name or not price.is_finite() or price <= 0:
            raise ValueError

    except (InvalidOperation, ValueError, TypeError):
        return jsonify({
            "message": "Enter a valid item name and positive price"
        }), 400

    item_id = str(uuid.uuid4())

    item = {
        "restaurant_id": get_restaurant_id(),
        "item_id": item_id,
        "name": item_name,
        "price": price
    }

    try:
        get_table("Menus").put_item(Item=item)

        return jsonify({
            "message": "Menu item added successfully",
            "item": {
                "item_id": item_id,
                "name": item_name,
                "price": float(price)
            }
        }), 201

    except ClientError as error:
        return jsonify({
            "message": "Failed to add menu item",
            "error": error.response["Error"]["Message"]
        }), 500


# READ: View restaurant menu
@restaurant_bp.route("/menu", methods=["GET"])
@jwt_required()
def view_menu():
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    try:
        response = get_table("Menus").query(
            KeyConditionExpression="restaurant_id = :rid",
            ExpressionAttributeValues={
                ":rid": get_restaurant_id()
            }
        )

        menu_items = response.get("Items", [])

        while "LastEvaluatedKey" in response:
            response = get_table("Menus").query(
                KeyConditionExpression="restaurant_id = :rid",
                ExpressionAttributeValues={
                    ":rid": get_restaurant_id()
                },
                ExclusiveStartKey=response["LastEvaluatedKey"]
            )
            menu_items.extend(response.get("Items", []))

        return jsonify({
            "menu": [
                {
                    "item_id": item["item_id"],
                    "name": item["name"],
                    "price": float(item["price"])
                }
                for item in menu_items
            ]
        }), 200

    except ClientError as error:
        return jsonify({
            "message": "Failed to retrieve menu",
            "error": error.response["Error"]["Message"]
        }), 500


# UPDATE: Edit a menu item
@restaurant_bp.route("/menu/<item_id>", methods=["PUT"])
@jwt_required()
def update_menu_item(item_id):
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json() or {}
    item_name = data.get("name", "").strip()

    try:
        price = Decimal(str(data.get("price")))

        if not item_name or not price.is_finite() or price <= 0:
            raise ValueError

    except (InvalidOperation, ValueError, TypeError):
        return jsonify({
            "message": "Enter a valid item name and positive price"
        }), 400

    try:
        response = get_table("Menus").update_item(
            Key={
                "restaurant_id": get_restaurant_id(),
                "item_id": item_id
            },
            UpdateExpression="SET #n = :name, #p = :price",
            ConditionExpression="attribute_exists(item_id)",
            ExpressionAttributeNames={
                "#n": "name",
                "#p": "price"
            },
            ExpressionAttributeValues={
                ":name": item_name,
                ":price": price
            },
            ReturnValues="ALL_NEW"
        )

        updated = response["Attributes"]

        return jsonify({
            "message": "Menu item updated successfully",
            "item": {
                "item_id": updated["item_id"],
                "name": updated["name"],
                "price": float(updated["price"])
            }
        }), 200

    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return jsonify({"message": "Menu item not found"}), 404

        return jsonify({
            "message": "Failed to update menu item",
            "error": error.response["Error"]["Message"]
        }), 500


# DELETE: Remove a menu item
@restaurant_bp.route("/menu/<item_id>", methods=["DELETE"])
@jwt_required()
def delete_menu_item(item_id):
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    try:
        get_table("Menus").delete_item(
            Key={
                "restaurant_id": get_restaurant_id(),
                "item_id": item_id
            },
            ConditionExpression="attribute_exists(item_id)"
        )

        return jsonify({
            "message": "Menu item deleted successfully"
        }), 200

    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return jsonify({"message": "Menu item not found"}), 404

        return jsonify({
            "message": "Failed to delete menu item",
            "error": error.response["Error"]["Message"]
        }), 500


# NEW: GET ALL ORDERS FOR THIS RESTAURANT
@restaurant_bp.route("/orders", methods=["GET"])
@jwt_required()
def get_restaurant_orders():
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    try:
        table = get_table("Orders")

        response = table.scan(
            FilterExpression=Attr("restaurant_id").eq(
                get_restaurant_id()
            )
        )

        orders = response.get("Items", [])

        while "LastEvaluatedKey" in response:
            response = table.scan(
                FilterExpression=Attr("restaurant_id").eq(
                    get_restaurant_id()
                ),
                ExclusiveStartKey=response["LastEvaluatedKey"]
            )
            orders.extend(response.get("Items", []))

        orders.sort(
            key=lambda order: order.get("created_at", ""),
            reverse=True
        )

        return jsonify({
            "message": "Restaurant orders retrieved successfully",
            "total_orders": len(orders),
            "orders": [
                format_order(order) for order in orders
            ]
        }), 200

    except ClientError as error:
        return jsonify({
            "message": "Failed to retrieve restaurant orders",
            "error": error.response["Error"]["Message"]
        }), 500


# NEW: ACCEPT OR REJECT A CUSTOMER ORDER
@restaurant_bp.route("/orders/<order_id>/status", methods=["PATCH"])
@jwt_required()
def update_order_status(order_id):
    if not has_restaurant_access():
        return jsonify({"message": "Access denied"}), 403

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    if new_status not in ["Accepted", "Rejected"]:
        return jsonify({
            "message": "Status must be Accepted or Rejected"
        }), 400

    try:
        table = get_table("Orders")

        # Verify that this order belongs to this restaurant
        order_response = table.get_item(
            Key={"order_id": order_id}
        )

        order = order_response.get("Item")

        if not order:
            return jsonify({"message": "Order not found"}), 404

        if order.get("restaurant_id") != get_restaurant_id():
            return jsonify({"message": "Access denied for this order"}), 403

        if order.get("status") != "Pending":
            return jsonify({
                "message": "Only pending orders can be updated",
                "current_status": order.get("status")
            }), 409

        response = table.update_item(
            Key={"order_id": order_id},
            UpdateExpression="SET #s = :status",
            ConditionExpression="#s = :pending AND restaurant_id = :rid",
            ExpressionAttributeNames={
                "#s": "status"
            },
            ExpressionAttributeValues={
                ":status": new_status,
                ":pending": "Pending",
                ":rid": get_restaurant_id()
            },
            ReturnValues="ALL_NEW"
        )

        updated_order = response["Attributes"]

        return jsonify({
            "message": f"Order {new_status.lower()} successfully",
            "order": format_order(updated_order)
        }), 200

    except ClientError as error:
        error_code = error.response["Error"]["Code"]

        if error_code == "ConditionalCheckFailedException":
            return jsonify({
                "message": "Order status has already been changed"
            }), 409

        return jsonify({
            "message": "Failed to update order status",
            "error": error.response["Error"]["Message"]
        }), 500
