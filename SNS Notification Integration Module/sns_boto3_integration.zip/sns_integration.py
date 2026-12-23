import boto3

sns = boto3.client("sns", region_name="ap-southeast-2")

TOPIC_ARN = "arn:aws:sns:ap-southeast-2:338180947020:FoodDeliveryNotifications"

def order_confirmation(order_id):
    return sns.publish(
        TopicArn=TOPIC_ARN,
        Subject="Order Confirmation",
        Message=f"Your order {order_id} is confirmed!"
    )

def order_status_update(order_id, status):
    return sns.publish(
        TopicArn=TOPIC_ARN,
        Subject="Order Status Update",
        Message=f"Order {order_id} status: {status}"

    )    
