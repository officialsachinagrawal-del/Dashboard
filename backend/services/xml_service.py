# xml file ko read kr ra ha h 

import xml.etree.ElementTree as ET


def read_products_xml():
    tree = ET.parse("data/products.xml")
    root = tree.getroot()

    products = []

    for product in root.findall("product"):
        products.append({
            "id": product.find("id").text,
            "name": product.find("name").text,
            "category": product.find("category").text,
            "price": float(product.find("price").text)
        })

    return products