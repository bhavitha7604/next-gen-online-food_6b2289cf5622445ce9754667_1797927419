
from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from boto3.dynamodb.conditions import Attr
from botocore.exceptions import ClientError
from decimal import Decimal
from datetime import datetime, timezone


delivery_bp = Blueprint("delivery", __name__)


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def check_delivery_access():
    claims = get_jwt()
    return claims.get("role") == "delivery"


def get_orders_table():
    import boto3

    dynamodb = boto3.resource(
        "dynamodb",
        region_name=current_app.config["AWS_REGION"]
    )

    return dynamodb.Table(current_app.config["ORDERS_TABLE"])


def get_delivery_table():
    import boto3

    dynamodb = boto3.resource(
        "dynamodb",
        region_name=current_app.config["AWS_REGION"]
    )

    return dynamodb.Table(current_app.config["DELIVERY_TABLE"])


def convert_decimals(value):
    """Convert DynamoDB Decimal values into JSON-safe numbers."""

    if isinstance(value, list):
        return [convert_decimals(item) for item in value]

    if isinstance(value, dict):
        return {
            key: convert_decimals(item)
            for key, item in value.items()
        }

    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)

    return value


def scan_all_orders():
    """Retrieve all orders, handling DynamoDB pagination."""

    table = get_orders_table()
    items = []

    response = table.scan()

    items.extend(response.get("Items", []))

    while "LastEvaluatedKey" in response:
        response = table.scan(
            ExclusiveStartKey=response["LastEvaluatedKey"]
        )
        items.extend(response.get("Items", []))

    return items


def get_order(order_id):
    response = get_orders_table().get_item(
        Key={"order_id": order_id}
    )

    return response.get("Item")


# --------------------------------------------------
# DELIVERY DASHBOARD
# --------------------------------------------------

@delivery_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def delivery_dashboard():

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    partner_id = str(get_jwt_identity())

    orders = scan_all_orders()

    assigned_orders = [
        order for order in orders
        if str(order.get("delivery_partner_id", "")) == partner_id
        and order.get("delivery_status") != "Delivered"
    ]

    return jsonify({
        "message": "Welcome to the Delivery Partner Dashboard",
        "delivery_partner_id": partner_id,
        "assigned_orders": convert_decimals(assigned_orders)
    }), 200


# --------------------------------------------------
# VIEW ASSIGNED ORDERS
# --------------------------------------------------

@delivery_bp.route("/orders", methods=["GET"])
@jwt_required()
def view_assigned_orders():

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    partner_id = str(get_jwt_identity())

    orders = scan_all_orders()

    assigned_orders = [
        order for order in orders
        if str(order.get("delivery_partner_id", "")) == partner_id
    ]

    assigned_orders.sort(
        key=lambda order: order.get("created_at", ""),
        reverse=True
    )

    return jsonify({
        "message": "Assigned orders retrieved successfully",
        "orders": convert_decimals(assigned_orders)
    }), 200


# --------------------------------------------------
# VIEW AVAILABLE ORDERS
# --------------------------------------------------

@delivery_bp.route("/available-orders", methods=["GET"])
@jwt_required()
def available_orders():

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    orders = scan_all_orders()

    available = [
        order for order in orders
        if order.get("status") == "Accepted"
        and not order.get("delivery_partner_id")
    ]

    available.sort(
        key=lambda order: order.get("created_at", ""),
        reverse=True
    )

    return jsonify({
        "message": "Available orders retrieved successfully",
        "orders": convert_decimals(available)
    }), 200


# --------------------------------------------------
# ACCEPT / CLAIM AN ORDER
# --------------------------------------------------

@delivery_bp.route("/orders/<order_id>/accept", methods=["POST"])
@jwt_required()
def accept_delivery_order(order_id):

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    partner_id = str(get_jwt_identity())

    table = get_orders_table()
    delivery_table = get_delivery_table()

    order = get_order(order_id)

    if not order:
        return jsonify({"message": "Order not found"}), 404

    if order.get("status") != "Accepted":
        return jsonify({
            "message": "Only restaurant-accepted orders can be assigned"
        }), 400

    if order.get("delivery_partner_id"):
        return jsonify({
            "message": "This order has already been assigned"
        }), 409

    now = datetime.now(timezone.utc).isoformat()

    try:
        # Atomically claim the order so another partner
        # cannot claim the same order at the same time.
        table.update_item(
            Key={"order_id": order_id},
            UpdateExpression=(
                "SET delivery_partner_id = :partner, "
                "delivery_status = :delivery_status, "
                "delivery_assigned_at = :assigned_at"
            ),
            ConditionExpression=(
                "#order_status = :accepted "
                "AND (attribute_not_exists(delivery_partner_id) "
                "OR delivery_partner_id = :empty)"
            ),
            ExpressionAttributeNames={
                "#order_status": "status"
            },
            ExpressionAttributeValues={
                ":partner": partner_id,
                ":delivery_status": "Assigned",
                ":assigned_at": now,
                ":accepted": "Accepted",
                ":empty": ""
            }
        )

        # Store the corresponding delivery record.
        delivery_table.put_item(
            Item={
                "delivery_id": order_id,
                "order_id": order_id,
                "delivery_partner_id": partner_id,
                "status": "Assigned",
                "assigned_at": now
            }
        )

        return jsonify({
            "message": "Order successfully assigned to you",
            "order_id": order_id,
            "delivery_status": "Assigned"
        }), 200

    except ClientError as error:

        error_code = error.response.get(
            "Error", {}
        ).get("Code")

        if error_code == "ConditionalCheckFailedException":
            return jsonify({
                "message": "This order has already been assigned. Refresh your dashboard."
            }), 409

        current_app.logger.exception(
            "Unable to assign delivery order"
        )

        return jsonify({
            "message": "Unable to accept this order"
        }), 500


# --------------------------------------------------
# UPDATE DELIVERY STATUS
# --------------------------------------------------

@delivery_bp.route(
    "/orders/<order_id>/status",
    methods=["PATCH"]
)
@jwt_required()
def update_delivery_status(order_id):

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    partner_id = str(get_jwt_identity())

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    allowed_statuses = ["Picked Up", "Delivered"]

    if new_status not in allowed_statuses:
        return jsonify({
            "message": "Status must be Picked Up or Delivered"
        }), 400

    table = get_orders_table()
    delivery_table = get_delivery_table()

    order = get_order(order_id)

    if not order:
        return jsonify({"message": "Order not found"}), 404

    if str(order.get("delivery_partner_id", "")) != partner_id:
        return jsonify({
            "message": "You are not assigned to this order"
        }), 403

    current_status = order.get("delivery_status")

    if new_status == "Picked Up" and current_status != "Assigned":
        return jsonify({
            "message": "Only assigned orders can be marked as Picked Up"
        }), 400

    if new_status == "Delivered" and current_status != "Picked Up":
        return jsonify({
            "message": "Pick up the order before marking it Delivered"
        }), 400

    now = datetime.now(timezone.utc).isoformat()

    try:
        table.update_item(
            Key={"order_id": order_id},
            UpdateExpression=(
                "SET delivery_status = :new_status, "
                "delivery_updated_at = :updated_at"
            ),
            ConditionExpression=(
                "delivery_partner_id = :partner "
                "AND delivery_status = :old_status"
            ),
            ExpressionAttributeValues={
                ":new_status": new_status,
                ":updated_at": now,
                ":partner": partner_id,
                ":old_status": current_status
            }
        )

        delivery_table.update_item(
            Key={"delivery_id": order_id},
            UpdateExpression=(
                "SET #status = :new_status, "
                "updated_at = :updated_at"
            ),
            ExpressionAttributeNames={
                "#status": "status"
            },
            ExpressionAttributeValues={
                ":new_status": new_status,
                ":updated_at": now
            }
        )

        return jsonify({
            "message": f"Order marked as {new_status}",
            "order_id": order_id,
            "delivery_status": new_status
        }), 200

    except ClientError as error:

        error_code = error.response.get(
            "Error", {}
        ).get("Code")

        if error_code == "ConditionalCheckFailedException":
            return jsonify({
                "message": "The order status has changed. Refresh and try again."
            }), 409

        current_app.logger.exception(
            "Unable to update delivery status"
        )

        return jsonify({
            "message": "Unable to update delivery status"
        }), 500


# --------------------------------------------------
# DELIVERY PARTNER AVAILABILITY
# --------------------------------------------------

@delivery_bp.route("/status", methods=["GET"])
@jwt_required()
def delivery_status():

    if not check_delivery_access():
        return jsonify({"message": "Access denied"}), 403

    partner_id = str(get_jwt_identity())

    orders = scan_all_orders()

    active_orders = [
        order for order in orders
        if str(order.get("delivery_partner_id", "")) == partner_id
        and order.get("delivery_status") != "Delivered"
    ]

    status = "On Delivery" if active_orders else "Available"

    return jsonify({
        "delivery_partner_id": partner_id,
        "status": status
    }), 200
