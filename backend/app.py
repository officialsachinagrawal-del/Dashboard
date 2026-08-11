from flask import Flask, jsonify # health api ke lie
import pandas as pd    # prduct ke lie
import json # order.json ke lie 
from services.xml_service import read_products_xml
from services.api_service import get_countries  # countries API ke lie
from flask_cors import CORS
from utils.transform import normalize_countries
import xml.etree.ElementTree as ET

app = Flask(__name__)
CORS(app)


@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "Flask API is running"
    })

@app.route("/api/products")

def products():
    data = pd.read_csv("data/Products.csv")
    data.columns = data.columns.str.strip()

    return jsonify(data.to_dict(orient="records"))

#? orders endpoints
@app.route("/api/orders")
def orders():
    with open("data/Orders.json", "r") as file:
        #! Json data ko python list me convert kr rha h 
        data = json.load(file)
        
        #! flask data ko frontend ke lie json response bana rha h 
    return jsonify(data)

#? shipments endpoints
@app.route("/api/shipments")
def shipments():
    try:
        tree = ET.parse("data/shipments.xml")
        root = tree.getroot()

        data = []

        for shipment in root.findall("shipment"):
            data.append({
                "shipment_id": shipment.findtext("shipment_id"),
                "order_id": shipment.findtext("order_id"),
                "delivery_days": int(shipment.findtext("delivery_days")),
                "status": shipment.findtext("status")
            })

        return jsonify({
            "success": True,
            "data": data
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500
        
#* xml product endpoints 
@app.route("/api/xml-products")
def xml_products():
    data = read_products_xml()
    return jsonify({
        "success": True,
        "data": data
    })


#* RestCountries v3.1 API endpoint
@app.route("/api/countries")
def countries():
    try:
        data = get_countries()
        
        normalize_data = normalize_countries(data)
        
        return jsonify({
            "success": True,
            "total": len(normalize_data),
            "data": normalize_data
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
        }), 500
        
#! dashoboard summary api h ye 
@app.route("/api/dashboard-summary")
def dashboard_summary():
    try:
        # -------------------------
        # Products
        # -------------------------
        products_df = pd.read_csv("data/products.csv")
        total_products = len(products_df)

        # -------------------------
        # Orders
        # -------------------------
        with open("data/orders.json", "r") as file:
            orders_data = json.load(file)

        # Orders JSON list honi chahiye
        orders = orders_data.get('orders',[])
        
        total_orders = len(orders)
        #! revenue
        total_revenue = 0
        
        for order in orders:
            for item in order.get('items',[]):
                qty = item.get('qty',0)
                price = item.get('price',0)
                
        # -------------------------
        # Revenue
        # -------------------------
                total_revenue += qty * price

        # -------------------------
        # Categories
        # -------------------------
        categories = 0

        if "category" in products_df.columns:
            categories = products_df["category"].nunique()



        # -------------------------
        # Final Response
        # -------------------------
        return jsonify({
            "success": True,
            "data": {
                "totalProducts": total_products,
                "totalOrders": total_orders,
                "totalRevenue": total_revenue,
                "categories": categories
            }
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


if __name__ == "__main__":
    
    app.run(debug=True)