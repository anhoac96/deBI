# Task 1 - Import required libraries
from pyspark.sql import SparkSession
import urllib.request
import os

# Task 2 - Create a spark session
spark = SparkSession.builder \
    .appName("NASA Airfoil Noise") \
    .getOrCreate()

# Task 3 - Download and load the csv file into a dataframe
url = "https://cf-courses-data.s3.us.cloud-object-storage.appdomain.cloud/IBMSkillsNetwork-BD0231EN-Coursera/datasets/NASA_airfoil_noise_raw.csv"
filename = "NASA_airfoil_noise_raw.csv"

# Tải file nếu chưa có
if not os.path.exists(filename):
    print("Downloading dataset...")
    urllib.request.urlretrieve(url, filename)

# Đọc file CSV bằng Spark
df = spark.read.csv(filename, header=True, inferSchema=True)

# Task 4 - Print top 5 rows of the dataset
df.show(5)

# In schema để kiểm tra
df.printSchema()
