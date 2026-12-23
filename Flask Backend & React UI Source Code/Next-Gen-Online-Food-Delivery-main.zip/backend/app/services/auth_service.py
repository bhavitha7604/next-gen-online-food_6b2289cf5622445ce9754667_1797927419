
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token


def hash_password(password):
    """Securely hash a user's password."""
    return generate_password_hash(password)


def verify_password(stored_hash, password):
    """Verify the entered password."""
    return check_password_hash(stored_hash, password)


def generate_token(user_id, role):
    """Generate JWT access token for the user."""
    return create_access_token(
        identity=str(user_id),
        additional_claims={"role": role}
    )
