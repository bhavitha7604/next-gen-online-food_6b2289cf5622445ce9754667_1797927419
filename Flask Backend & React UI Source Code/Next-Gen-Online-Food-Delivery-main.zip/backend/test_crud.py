
import boto3
import uuid
from boto3.dynamodb.conditions import Attr
from app import create_app

app = create_app()

with app.app_context():
    region = app.config["AWS_REGION"]
    dynamodb = boto3.resource("dynamodb", region_name=region)

    table_names = ["Restaurants", "Menus", "Orders", "Delivery"]

    for table_name in table_names:
        print(f"\n--- Testing {table_name} ---")

        table = dynamodb.Table(table_name)
        description = table.meta.client.describe_table(
            TableName=table_name
        )["Table"]

        key_schema = description["KeySchema"]
        attribute_types = {
            item["AttributeName"]: item["AttributeType"]
            for item in description["AttributeDefinitions"]
        }

        # Generate unique values for the table's primary key
        test_key = {}

        for key in key_schema:
            name = key["AttributeName"]
            data_type = attribute_types[name]

            if data_type == "N":
                test_key[name] = str(uuid.uuid4().int % 1000000000)
                test_key[name] = int(test_key[name])
            elif data_type == "B":
                test_key[name] = uuid.uuid4().bytes
            else:
                test_key[name] = "crud_test_" + str(uuid.uuid4())

        partition_key = next(
            item["AttributeName"]
            for item in key_schema
            if item["KeyType"] == "HASH"
        )

        try:
            # CREATE
            item = {
                **test_key,
                "crud_test_record": "Temporary BiteRoute CRUD Test",
                "crud_test_note": "Created"
            }

            table.put_item(
                Item=item,
                ConditionExpression=Attr(partition_key).not_exists()
            )
            print("CREATE: SUCCESS")

            # READ
            response = table.get_item(Key=test_key)
            if "Item" not in response:
                raise Exception("Test record could not be read")
            print("READ: SUCCESS")

            # UPDATE
            table.update_item(
                Key=test_key,
                UpdateExpression="SET crud_test_note = :value",
                ExpressionAttributeValues={
                    ":value": "Updated successfully"
                }
            )
            print("UPDATE: SUCCESS")

            # DELETE
            table.delete_item(Key=test_key)
            print("DELETE: SUCCESS")

            # VERIFY DELETION
            response = table.get_item(Key=test_key)
            if "Item" not in response:
                print("DELETE VERIFICATION: SUCCESS")
            else:
                print("WARNING: Test record still exists")

        except Exception as error:
            print("ERROR:", error)

            # Try to remove the temporary test record
            try:
                table.delete_item(Key=test_key)
                print("Cleanup attempted.")
            except Exception as cleanup_error:
                print("Cleanup error:", cleanup_error)

    print("\nCRUD TESTING FINISHED")
