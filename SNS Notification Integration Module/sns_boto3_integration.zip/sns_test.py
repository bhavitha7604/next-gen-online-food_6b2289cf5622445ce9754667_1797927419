import boto3

sns = boto3.client("sns", region_name="ap-southeast-2")

response = sns.publish(
    TopicArn="arn:aws:sns:ap-southeast-2:338180947020:FoodDeliveryNotifications",
    Subject="Boto3 Test Notification",
    Message="Food Delivery backend successfully sent a notification using Python Boto3!"
)

print("Notification sent successfully!")
print("Message ID:", response["MessageId"])
