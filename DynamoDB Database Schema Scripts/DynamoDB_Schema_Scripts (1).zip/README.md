# DynamoDB Schema Scripts

This package documents and initializes the five DynamoDB tables used by the food delivery application.

## Tables and keys

| Table | Partition key | Sort key |
|---|---|---|
| Users | user_id (String) | — |
| Restaurants | restaurant_id (String) | — |
| Menus | restaurant_id (String) | item_id (String) |
| Orders | order_id (String) | — |
| Delivery | delivery_id (String) | — |

These key definitions match the table list shown in the supplied AWS console screenshot.
DynamoDB does not require fixed definitions for non-key attributes; example application
fields are documented in the individual `*_schema.py` files.

## Requirements

- Python 3.9+
- AWS account and permission to list/create DynamoDB tables and write items
- AWS credentials configured locally (for example, with `aws configure`)

## Setup

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
```

Set the AWS region in `create_tables.py` and `insert_sample_data.py` to the region
where your tables live. The screenshot shows `ap-southeast-2`.

## Run

```bash
python create_tables.py
```

The script creates missing tables and skips tables that already exist. It does not
delete or overwrite existing tables.

Optional demo records:

```bash
python insert_sample_data.py
```

The sample data is illustrative. Do not use the placeholder password hash in a
real application. Review and remove demo records if they are not wanted.

## Files

- `create_tables.py`: creates the five tables
- `schemas.py`: table key definitions
- `users_schema.py`, `restaurants_schema.py`, `menus_schema.py`,
  `orders_schema.py`, `delivery_schema.py`: non-key field documentation
- `insert_sample_data.py`: optional sample records
