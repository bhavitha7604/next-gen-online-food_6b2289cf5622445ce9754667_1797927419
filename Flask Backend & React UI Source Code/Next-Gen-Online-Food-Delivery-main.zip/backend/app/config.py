
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-later")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-key-change-later")
    JWT_ACCESS_TOKEN_EXPIRES = 3600

    SQLALCHEMY_DATABASE_URI = "sqlite:///biteroute.db"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")

    USERS_TABLE = "Users"
    RESTAURANTS_TABLE = "Restaurants"
    MENUS_TABLE = "Menus"
    ORDERS_TABLE = "Orders"
    DELIVERY_TABLE = "Delivery"
