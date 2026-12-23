
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "Users"

    user_id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False)


class Restaurant(db.Model):
    __tablename__ = "Restaurants"

    restaurant_id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    cuisine = db.Column(db.String(100))
    rating = db.Column(db.Float, default=0)


class Menu(db.Model):
    __tablename__ = "Menus"

    item_id = db.Column(db.String(50), primary_key=True)
    restaurant_id = db.Column(db.String(50), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)


class Order(db.Model):
    __tablename__ = "Orders"

    order_id = db.Column(db.String(50), primary_key=True)
    user_id = db.Column(db.String(50), nullable=False)
    restaurant_id = db.Column(db.String(50), nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(30), default="Pending")


class Delivery(db.Model):
    __tablename__ = "Delivery"

    delivery_id = db.Column(db.String(50), primary_key=True)
    order_id = db.Column(db.String(50), nullable=False)
    delivery_partner_id = db.Column(db.String(50))
    status = db.Column(db.String(30), default="Available")
