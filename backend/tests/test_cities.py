import pytest

from app.core.cities import CITY_STATE, STATES, state_for_city
from app.core.constants import BAR_COUNCIL_PRACTICE_STATES, BAR_COUNCIL_STATES
from app.services.matching import Need

CAPITALS = {
    "Amaravati": "Andhra Pradesh", "Itanagar": "Arunachal Pradesh", "Dispur": "Assam", "Patna": "Bihar",
    "Raipur": "Chhattisgarh", "Panaji": "Goa", "Gandhinagar": "Gujarat", "Chandigarh": "Chandigarh",
    "Shimla": "Himachal Pradesh", "Ranchi": "Jharkhand", "Bengaluru": "Karnataka", "Thiruvananthapuram": "Kerala",
    "Bhopal": "Madhya Pradesh", "Mumbai": "Maharashtra", "Imphal": "Manipur", "Shillong": "Meghalaya",
    "Aizawl": "Mizoram", "Kohima": "Nagaland", "Bhubaneswar": "Odisha", "Jaipur": "Rajasthan", "Gangtok": "Sikkim",
    "Chennai": "Tamil Nadu", "Hyderabad": "Telangana", "Agartala": "Tripura", "Lucknow": "Uttar Pradesh",
    "Dehradun": "Uttarakhand", "Kolkata": "West Bengal", "New Delhi": "Delhi", "Srinagar": "Jammu & Kashmir",
    "Leh": "Ladakh", "Puducherry": "Puducherry", "Port Blair": "Andaman & Nicobar Islands",
    "Kavaratti": "Lakshadweep", "Daman": "Dadra & Nagar Haveli and Daman & Diu", "Ludhiana": "Punjab",
    "Gurugram": "Haryana",
}
BIG_CITIES = (
    "Mumbai Delhi Bengaluru Hyderabad Ahmedabad Chennai Kolkata Surat Pune Jaipur Lucknow Kanpur Nagpur Indore "
    "Thane Bhopal Visakhapatnam Patna Vadodara Ghaziabad Ludhiana Agra Nashik Faridabad Meerut Rajkot Varanasi "
    "Srinagar Aurangabad Dhanbad Amritsar Allahabad Ranchi Howrah Coimbatore Jabalpur Gwalior Vijayawada Jodhpur "
    "Madurai Raipur Kota Guwahati Chandigarh Solapur Mysore Tiruchirappalli Bareilly Moradabad Gurgaon Aligarh "
    "Jalandhar Bhubaneswar Salem Warangal Thiruvananthapuram Guntur Bhiwandi Saharanpur Gorakhpur Bikaner Amravati "
    "Noida Jamshedpur Cuttack Kochi Dehradun Ujjain Siliguri Jammu Mangalore Erode Belgaum Ambattur Tirunelveli "
    "Gaya Jalgaon Udaipur Kozhikode Akola Kurnool Rajahmundry Bokaro Bellary Patiala Gopalpur Agartala Bhagalpur "
    "Muzaffarnagar Bhatpara Panihati Latur Dhule Rohtak Korba Bhilwara Brahmapur Muzaffarpur Ahmednagar Mathura "
    "Kollam Avadi Kadapa Anantapur Tiruppur Nanded Kolhapur Ajmer Gulbarga Jamnagar Ujjain Loni Siliguri Jhansi "
    "Ulhasnagar Nellore Jammu Sangli Belgaum Mangalore Ambattur Tirunelveli Malegaon Gaya Jalgaon Udaipur Kakinada"
).split()


def test_table_is_big_and_consistent():
    assert len(CITY_STATE) >= 300
    assert set(CITY_STATE.values()) <= STATES
    assert len(STATES) == 36  # 28 states and 8 UTs


@pytest.mark.parametrize("city,state", CAPITALS.items())
def test_every_capital_resolves(city, state):
    assert state_for_city(city) == state


def test_seed_cities_resolve():
    for city in ("New Delhi", "Hyderabad", "Chennai", "Chandigarh", "Kolkata"):
        assert state_for_city(city)


def test_lookup_is_forgiving():
    assert state_for_city("  pune ") == "Maharashtra"
    assert state_for_city("Bangalore") == state_for_city("Bengaluru") == "Karnataka"
    assert state_for_city("Pune, Maharashtra") == "Maharashtra"
    assert state_for_city("Koramangala, Bengaluru") == "Karnataka"
    assert state_for_city("Pimpri-Chinchwad") == "Maharashtra"


def test_unknown_or_empty_city_has_no_state():
    assert state_for_city("Nowhereville") is None
    assert state_for_city("") is None and state_for_city(None) is None


def test_most_populous_cities_are_covered():
    missing = {c for c in BIG_CITIES if state_for_city(c) is None and c not in {"Gopalpur", "Loni", "Ambattur"}}
    assert not missing, missing


def test_explicit_state_overrides_the_city_lookup():
    assert Need(city="Pune").effective_state == "Maharashtra"
    assert Need(city="Pune", state="Goa").effective_state == "Goa"
    assert Need(city="Nowhereville").effective_state is None


def test_practice_states_default_to_the_principal_state():
    assert set(BAR_COUNCIL_PRACTICE_STATES) == set(BAR_COUNCIL_STATES)
    for code, options in BAR_COUNCIL_PRACTICE_STATES.items():
        assert options[0] == BAR_COUNCIL_STATES[code]
        assert set(options) <= STATES
    assert BAR_COUNCIL_PRACTICE_STATES["PH"] == ["Punjab", "Haryana", "Chandigarh"]
    assert BAR_COUNCIL_PRACTICE_STATES["MH"] == ["Maharashtra", "Goa"]
