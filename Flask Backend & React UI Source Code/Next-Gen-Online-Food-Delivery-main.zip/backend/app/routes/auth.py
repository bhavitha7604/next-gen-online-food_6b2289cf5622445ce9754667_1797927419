
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from app.services.auth_service import (
    hash_password,
    verify_password,
    generate_token
)

from app.database.models import db, User

auth_bp = Blueprint("auth", __name__)


# REGISTER USER
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    role = data.get("role", "").strip().lower()

    if not all([name, email, password, role]):
        return jsonify({"message": "All fields are required"}), 400

    if role not in ["customer", "restaurant", "delivery"]:
        return jsonify({"message": "Invalid role"}), 400

    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400

    # Check whether email already exists
    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        return jsonify({"message": "Email already registered"}), 409

    # Create new database user
    new_user = User(
        user_id=email,
        name=name,
        email=email,
        password=hash_password(password),
        role=role
    )

    try:
        db.session.add(new_user)
        db.session.commit()

        return jsonify({
            "message": "Registration successful",
            "user": {
                "user_id": new_user.user_id,
                "name": new_user.name,
                "email": new_user.email,
                "role": new_user.role
            }
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"message": "Registration failed"}), 500


# LOGIN USER
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"message": "Email and password are required"}), 400

    # Find user in SQLite database
    user = User.query.filter_by(email=email).first()

    if not user or not verify_password(user.password, password):
        return jsonify({"message": "Invalid email or password"}), 401

    # Generate JWT token
    token = generate_token(user.user_id, user.role)

    return jsonify({
        "message": "Login successful",
        "access_token": token,
        "user": {
            "user_id": user.user_id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# GET USER PROFILE
@auth_bp.route("/profile", methods=["GET"])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    claims = get_jwt()

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"message": "User not found"}), 404

    return jsonify({
        "user_id": user.user_id,
        "name": user.name,
        "email": user.email,
        "role": claims.get("role"),
        "message": "Authentication successful"
    }), 200
