"""Fixed city -> state table used for the "Same state" ranking bonus (AGENTS.md section 8).

Covers every state and UT capital, the most populous Indian cities and district headquarters, common
alternate spellings (Bangalore, Bombay, Calcutta ...) and every city in the dev seed data. Names that exist in
more than one state (Aurangabad, Bilaspur, Udaipur ...) are listed only for the larger or better known city.
An unknown city simply gets no state points.
"""
import re

_CITIES_BY_STATE: dict[str, str] = {
    "Andhra Pradesh": """Visakhapatnam, Vizag, Vijayawada, Guntur, Nellore, Kurnool, Rajahmundry, Rajamahendravaram, Tirupati,
        Kakinada, Kadapa, Anantapur, Eluru, Ongole, Vizianagaram, Machilipatnam, Adoni, Tenali, Proddatur, Chittoor,
        Hindupur, Srikakulam, Bhimavaram, Madanapalle, Guntakal, Dharmavaram, Gudivada, Narasaraopet, Tadipatri,
        Tadepalligudem, Amaravati, Chilakaluripet, Nandyal, Palakollu, Kavali, Bapatla, Puttur, Sattenapalle""",
    "Arunachal Pradesh": "Itanagar, Naharlagun, Pasighat, Tawang, Ziro, Along, Tezu, Bomdila, Roing",
    "Assam": """Guwahati, Gauhati, Dispur, Silchar, Dibrugarh, Jorhat, Nagaon, Tinsukia, Tezpur, Bongaigaon, Dhubri, Diphu,
        North Lakhimpur, Karimganj, Sivasagar, Goalpara, Barpeta, Golaghat, Kokrajhar, Haflong, Sribhumi""",
    "Bihar": """Patna, Gaya, Bhagalpur, Muzaffarpur, Darbhanga, Purnia, Arrah, Begusarai, Katihar, Munger, Chhapra, Bettiah,
        Saharsa, Hajipur, Sasaram, Dehri, Siwan, Motihari, Nawada, Bagaha, Buxar, Kishanganj, Sitamarhi, Jamalpur,
        Jehanabad, Bihar Sharif, Araria, Supaul, Madhubani, Samastipur, Lakhisarai, Bodh Gaya, Danapur""",
    "Chhattisgarh": """Raipur, Naya Raipur, Bhilai, Bilaspur, Korba, Durg, Rajnandgaon, Raigarh, Jagdalpur, Ambikapur, Dhamtari,
        Chirmiri, Mahasamund, Kanker, Kawardha, Bhatapara""",
    "Goa": "Panaji, Panjim, Margao, Madgaon, Vasco da Gama, Mapusa, Ponda, Bicholim, Curchorem",
    "Gujarat": """Ahmedabad, Surat, Vadodara, Baroda, Rajkot, Bhavnagar, Jamnagar, Junagadh, Gandhinagar, Gandhidham, Anand,
        Nadiad, Morbi, Mehsana, Bharuch, Porbandar, Palanpur, Valsad, Vapi, Navsari, Veraval, Bhuj, Godhra, Patan,
        Surendranagar, Amreli, Botad, Dahod, Ankleshwar, Kalol, Himatnagar, Deesa, Modasa, Wadhwan, Gondal, Palitana,
        Mundra, Sanand, Dholka, Vallabh Vidyanagar""",
    "Haryana": """Faridabad, Gurugram, Gurgaon, Panipat, Ambala, Yamunanagar, Rohtak, Hisar, Karnal, Sonipat, Sonepat, Panchkula,
        Bhiwani, Sirsa, Bahadurgarh, Jind, Thanesar, Kaithal, Rewari, Palwal, Narnaul, Fatehabad, Kurukshetra, Hansi,
        Jhajjar, Mahendragarh, Charkhi Dadri, Nuh, Manesar, Ballabgarh""",
    "Himachal Pradesh": """Shimla, Simla, Dharamshala, Dharamsala, Solan, Mandi, Palampur, Baddi, Nahan, Kullu, Manali, Hamirpur,
        Una, Chamba, Kangra, Sundernagar, Paonta Sahib, Kasauli, Nurpur""",
    "Jharkhand": """Ranchi, Jamshedpur, Dhanbad, Bokaro Steel City, Bokaro, Deoghar, Phusro, Hazaribagh, Hazaribag, Giridih,
        Ramgarh, Medininagar, Daltonganj, Chirkunda, Jhumri Telaiya, Sahibganj, Dumka, Chaibasa, Lohardaga, Godda,
        Gumla, Pakur, Koderma, Chatra, Simdega, Adityapur, Mango""",
    "Karnataka": """Bengaluru, Bangalore, Mysuru, Mysore, Hubballi, Hubli, Dharwad, Hubballi-Dharwad, Mangaluru, Mangalore,
        Belagavi, Belgaum, Kalaburagi, Gulbarga, Davanagere, Davangere, Ballari, Bellary, Vijayapura, Bijapur,
        Shivamogga, Shimoga, Tumakuru, Tumkur, Raichur, Bidar, Hosapete, Hospet, Hassan, Udupi, Mandya, Chitradurga,
        Kolar, Chikkamagaluru, Chikmagalur, Gadag, Karwar, Ramanagara, Bagalkot, Koppal, Haveri, Madikeri, Yadgir,
        Chikkaballapur, Sirsi, Bhadravati, Gangavati, Ranebennuru, Kushalnagar, Whitefield""",
    "Kerala": """Thiruvananthapuram, Trivandrum, Kochi, Cochin, Kozhikode, Calicut, Thrissur, Trichur, Kollam, Quilon,
        Alappuzha, Alleppey, Palakkad, Palghat, Malappuram, Kannur, Cannanore, Kottayam, Kasaragod, Pathanamthitta,
        Idukki, Ernakulam, Thalassery, Kayamkulam, Manjeri, Payyannur, Neyyattinkara, Attingal, Changanassery, Tirur,
        Kanhangad, Perinthalmanna, Guruvayur, Irinjalakuda, Thodupuzha, Muvattupuzha, Kalpetta, Nedumangad, Varkala,
        Chalakudy, Aluva, Angamaly""",
    "Madhya Pradesh": """Indore, Bhopal, Jabalpur, Gwalior, Ujjain, Sagar, Dewas, Satna, Ratlam, Rewa, Katni, Singrauli,
        Burhanpur, Khandwa, Bhind, Chhindwara, Guna, Shivpuri, Vidisha, Chhatarpur, Damoh, Mandsaur, Khargone,
        Neemuch, Pithampur, Hoshangabad, Narmadapuram, Itarsi, Sehore, Morena, Betul, Seoni, Datia, Nagda, Dhar,
        Balaghat, Mandla, Sidhi, Shahdol, Tikamgarh, Panna, Ashok Nagar, Barwani, Raisen, Harda, Jhabua, Dindori,
        Umaria, Anuppur, Agar Malwa, Alirajpur, Mhow""",
    "Maharashtra": """Mumbai, Bombay, Pune, Poona, Nagpur, Thane, Nashik, Nasik, Pimpri-Chinchwad, Pimpri Chinchwad, Aurangabad,
        Chhatrapati Sambhajinagar, Solapur, Bhiwandi, Amravati, Nanded, Kolhapur, Sangli, Malegaon, Jalgaon, Akola,
        Latur, Dhule, Ahmednagar, Ahilyanagar, Chandrapur, Parbhani, Ichalkaranji, Jalna, Ambarnath, Bhusawal,
        Panvel, Badlapur, Beed, Gondia, Satara, Barshi, Yavatmal, Achalpur, Osmanabad, Dharashiv, Nandurbar, Wardha,
        Udgir, Hinganghat, Navi Mumbai, Kalyan, Dombivli, Kalyan-Dombivli, Vasai-Virar, Vasai, Virar, Mira-Bhayandar,
        Mira Bhayandar, Ulhasnagar, Ratnagiri, Sindhudurg, Washim, Buldhana, Bhandara, Gadchiroli, Hingoli,
        Lonavala, Karad, Pandharpur, Baramati, Miraj, Alibag, Mahabaleshwar, Shirdi, Kharghar""",
    "Manipur": "Imphal, Thoubal, Bishnupur, Churachandpur, Kakching, Ukhrul",
    "Meghalaya": "Shillong, Tura, Jowai, Nongstoin, Baghmara, Cherrapunji",
    "Mizoram": "Aizawl, Lunglei, Champhai, Serchhip, Kolasib",
    "Nagaland": "Kohima, Dimapur, Mokokchung, Tuensang, Wokha, Zunheboto",
    "Odisha": """Bhubaneswar, Cuttack, Rourkela, Berhampur, Brahmapur, Sambalpur, Puri, Balasore, Bhadrak, Baripada, Balangir,
        Bolangir, Jharsuguda, Jeypore, Bargarh, Rayagada, Kendujhar, Keonjhar, Angul, Dhenkanal, Paradip, Koraput,
        Jajpur, Talcher, Sundargarh, Phulbani, Kendrapara, Nabarangpur""",
    "Punjab": """Ludhiana, Amritsar, Jalandhar, Patiala, Bathinda, Mohali, Sahibzada Ajit Singh Nagar, Pathankot, Hoshiarpur,
        Batala, Moga, Abohar, Malerkotla, Khanna, Phagwara, Muktsar, Barnala, Firozpur, Ferozepur, Kapurthala,
        Rajpura, Sangrur, Fazilka, Gurdaspur, Rupnagar, Ropar, Faridkot, Mansa, Nawanshahr, Tarn Taran, Zirakpur,
        Nabha, Fatehgarh Sahib, Anandpur Sahib""",
    "Rajasthan": """Jaipur, Jodhpur, Kota, Bikaner, Ajmer, Udaipur, Bhilwara, Alwar, Bharatpur, Sikar, Pali, Sri Ganganagar,
        Hanumangarh, Tonk, Kishangarh, Beawar, Churu, Jhunjhunu, Barmer, Chittorgarh, Sawai Madhopur, Nagaur, Dausa,
        Baran, Bundi, Jhalawar, Jaisalmer, Dholpur, Karauli, Rajsamand, Banswara, Dungarpur, Sirohi, Mount Abu,
        Bhiwadi, Pushkar""",
    "Sikkim": "Gangtok, Namchi, Gyalshing, Mangan, Pelling",
    "Tamil Nadu": """Chennai, Madras, Coimbatore, Madurai, Tiruchirappalli, Trichy, Salem, Tiruppur, Erode, Tirunelveli, Vellore,
        Thoothukudi, Tuticorin, Dindigul, Thanjavur, Tanjore, Ranipet, Sivakasi, Karur, Udhagamandalam, Ooty, Hosur,
        Nagercoil, Kanchipuram, Kumbakonam, Rajapalayam, Pudukkottai, Ambur, Nagapattinam, Cuddalore, Tiruvannamalai,
        Pollachi, Karaikudi, Neyveli, Namakkal, Krishnagiri, Dharmapuri, Perambalur, Virudhunagar, Ariyalur, Theni,
        Ramanathapuram, Tenkasi, Villupuram, Kallakurichi, Mayiladuthurai, Tiruvarur, Tiruvallur, Chengalpattu,
        Tambaram, Avadi, Kodaikanal, Coonoor, Mettupalayam, Palani, Arakkonam, Tirupathur""",
    "Telangana": """Hyderabad, Secunderabad, Warangal, Hanamkonda, Nizamabad, Karimnagar, Khammam, Ramagundam, Mahbubnagar,
        Nalgonda, Adilabad, Suryapet, Siddipet, Miryalaguda, Jagtial, Mancherial, Kothagudem, Bodhan, Sangareddy,
        Medak, Vikarabad, Nirmal, Kamareddy, Wanaparthy, Gadwal, Jangaon, Bhongir, Peddapalli, Sircilla, Kagaznagar""",
    "Tripura": "Agartala, Dharmanagar, Kailasahar, Belonia, Ambassa, Khowai, Teliamura, Sabroom",
    "Uttar Pradesh": """Lucknow, Kanpur, Ghaziabad, Agra, Varanasi, Benares, Banaras, Meerut, Prayagraj, Allahabad, Bareilly,
        Aligarh, Moradabad, Saharanpur, Gorakhpur, Faizabad, Ayodhya, Firozabad, Jhansi, Muzaffarnagar, Mathura,
        Budaun, Rampur, Shahjahanpur, Farrukhabad, Maunath Bhanjan, Hapur, Etawah, Mirzapur, Bulandshahr, Sambhal,
        Amroha, Hardoi, Fatehpur, Raebareli, Rae Bareli, Orai, Sitapur, Bahraich, Modinagar, Unnao, Jaunpur,
        Lakhimpur, Hathras, Banda, Pilibhit, Barabanki, Mainpuri, Khurja, Gonda, Mughalsarai, Noida, Greater Noida,
        Vrindavan, Basti, Deoria, Azamgarh, Ballia, Ghazipur, Sultanpur, Lalitpur, Kasganj, Etah, Chandausi, Bijnor,
        Mau, Padrauna, Kushinagar, Bhadohi, Chitrakoot, Kannauj, Auraiya, Baghpat, Shamli, Siddharthnagar, Pratapgarh""",
    "Uttarakhand": """Dehradun, Haridwar, Roorkee, Haldwani, Rudrapur, Kashipur, Rishikesh, Pithoragarh, Nainital, Almora,
        Kotdwar, Mussoorie, Pauri, Tehri, Bageshwar, Champawat, Gopeshwar, Uttarkashi, Ramnagar, Sitarganj, Jaspur,
        Kathgodam, Gairsain""",
    "West Bengal": """Kolkata, Calcutta, Howrah, Durgapur, Asansol, Siliguri, Bardhaman, Burdwan, Malda, English Bazar,
        Baharampur, Berhampore, Habra, Kharagpur, Shantipur, Dankuni, Dhulian, Ranaghat, Haldia, Raiganj, Krishnanagar,
        Nabadwip, Medinipur, Midnapore, Jalpaiguri, Balurghat, Basirhat, Bankura, Chakdaha, Darjeeling, Alipurduar,
        Purulia, Jangipur, Bolpur, Bangaon, Cooch Behar, Kalimpong, Barasat, Bidhannagar, Salt Lake, Barrackpore,
        Dum Dum, Kalyani, Tamluk, Contai, Sainthia, Suri, Arambagh, Uluberia, Serampore, Chinsurah, Rishra, Baranagar,
        Panihati, Naihati, Bhatpara, Kamarhati, Titagarh, Budge Budge""",
    "Delhi": "New Delhi, Delhi, Dwarka, Rohini, Narela, Shahdara, Saket, Karol Bagh, Janakpuri, Pitampura",
    "Chandigarh": "Chandigarh",
    "Jammu & Kashmir": """Srinagar, Jammu, Anantnag, Baramulla, Sopore, Kathua, Udhampur, Punch, Poonch, Rajouri, Kupwara, Budgam,
        Pulwama, Ganderbal, Bandipora, Doda, Kishtwar, Samba, Reasi, Shopian, Kulgam, Ramban""",
    "Ladakh": "Leh, Kargil",
    "Puducherry": "Puducherry, Pondicherry, Karaikal, Mahe, Yanam",
    "Andaman & Nicobar Islands": "Port Blair",
    "Lakshadweep": "Kavaratti",
    "Dadra & Nagar Haveli and Daman & Diu": "Daman, Diu, Silvassa",
}

STATES: frozenset[str] = frozenset(_CITIES_BY_STATE)


def _key(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", name.lower()).strip()


def _build() -> dict[str, str]:
    table: dict[str, str] = {}
    for state, cities in _CITIES_BY_STATE.items():
        for city in cities.split(","):
            k = _key(city)
            if not k:
                continue
            if table.get(k, state) != state:
                raise RuntimeError(f"City {city.strip()!r} is listed under two states")
            table[k] = state
    return table


CITY_STATE: dict[str, str] = _build()


def state_for_city(city: str | None) -> str | None:
    """The state of a city, or None when it is not in the table.

    Accepts "Pune", "pune", "Pune, Maharashtra" and "Koramangala, Bengaluru" (each comma-separated part is tried).
    """
    if not city:
        return None
    for part in city.split(","):
        state = CITY_STATE.get(_key(part))
        if state:
            return state
    return None
