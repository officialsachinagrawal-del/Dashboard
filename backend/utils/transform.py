# countries ke format ko sahi kr raha h — v5 API ke naye field names ke saath
def normalize_countries(countries):
    normalized = []

    for country in countries:

        # Country name — v5 mein "names" hai (v3.1 mein "name" tha)
        name_data = country.get("names", {})

        if isinstance(name_data, dict):
            name = name_data.get("common", "N/A")
        else:
            name = str(name_data) if name_data else "N/A"

        # Capital — v5 mein "capitals" ek LIST of OBJECTS hai
        # har object: { "name": "New Delhi", "coordinates": {...}, ... }
        capital = "N/A"
        capital_data = country.get("capitals", [])

        if isinstance(capital_data, list) and capital_data:
            first_capital = capital_data[0]
            if isinstance(first_capital, dict):
                capital = first_capital.get("name", "N/A")
            else:
                capital = str(first_capital)
        elif isinstance(capital_data, str):
            capital = capital_data

        # Region
        region = country.get("region", "N/A")

        # Population
        population = country.get("population", 0)

        if not isinstance(population, (int, float)):
            population = 0

        # Area — v5 mein "area" ek OBJECT hai: { "kilometers": 8665, "miles": 3345.6 }
        area_data = country.get("area", 0)
        area = 0

        if isinstance(area_data, dict):
            area = area_data.get("kilometers", 0) or 0
        elif isinstance(area_data, (int, float)):
            area = area_data

        # Currency — v5 mein "currencies" ek LIST hai objects ki
        # har object: { "code": "INR", "name": "Indian rupee", "symbol": "₹" }
        currencies = country.get("currencies", [])
        currency = "N/A"

        if isinstance(currencies, list) and currencies:
            first = currencies[0]
            if isinstance(first, dict):
                currency = first.get("name", "N/A")
            else:
                currency = str(first)

        elif isinstance(currencies, dict) and currencies:
            # fallback agar kisi version mein dict aa jaye
            first_currency = next(iter(currencies.values()))
            if isinstance(first_currency, dict):
                currency = first_currency.get("name", "N/A")

        # Languages — v5 mein "languages" ek LIST hai objects ki
        # har object: { "name": "Hindi", "native_name": "हिन्दी", ... }
        languages = country.get("languages", [])
        language = "N/A"

        if isinstance(languages, list) and languages:
            lang_names = []
            for lang in languages:
                if isinstance(lang, dict):
                    lang_names.append(lang.get("name", ""))
                else:
                    lang_names.append(str(lang))
            language = ", ".join(filter(None, lang_names)) or "N/A"

        elif isinstance(languages, dict):
            # fallback agar kisi version mein dict aa jaye
            language = ", ".join(str(v) for v in languages.values())

        # Population Density
        if area > 0:
            population_density = population / area
        else:
            population_density = 0

        # Final normalized object
        normalized.append({
            "name": name,
            "capital": capital,
            "region": region,
            "population": population,
            "area": area,
            "currency": currency,
            "language": language,
            "population_density": round(population_density, 2)
        })

    return normalized