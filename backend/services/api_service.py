import requests

API_KEY = "rc_live_a332747a036b4735b372b922642121c1"

#! countries ka function — v5 API use ho rahi h (v3.1 deprecated thi)
def get_countries():
    url = "https://api.restcountries.com/countries/v5"

    headers = {
        "Authorization": f"Bearer {API_KEY}"
    }

    response = requests.get(url, headers=headers)
    response.raise_for_status()

    result = response.json()

    #! v5 response format: { "data": { "objects": [...], "total": N } }
    if isinstance(result, dict):
        data = result.get("data")

        if isinstance(data, dict):
            return data.get("objects", [])

    return []
