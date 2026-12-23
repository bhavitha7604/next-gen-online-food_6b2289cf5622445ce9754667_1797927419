
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from app.config import Config
from app.database.models import db


def create_app():
    app = Flask(__name__)

    # Load application configuration
    app.config.from_object(Config)

    # Enable frontend-backend communication
    CORS(app)

    # Initialize JWT authentication
    JWTManager(app)

    # Initialize SQLite database
    db.init_app(app)

    # Create all five database tables
    with app.app_context():
        db.create_all()

    # Register application routes
    from app.routes.auth import auth_bp
    from app.routes.customer import customer_bp
    from app.routes.restaurant import restaurant_bp
    from app.routes.delivery import delivery_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(customer_bp, url_prefix="/api/customer")
    app.register_blueprint(restaurant_bp, url_prefix="/api/restaurant")
    app.register_blueprint(delivery_bp, url_prefix="/api/delivery")

    # Home route
    @app.route("/")
    def home():
        return {
            "message": "Food Delivery API is running!",
            "status": "success"
        }

    return app
