export type QuickCommerceStore = "blinkit" | "zepto";

export interface GroceryCatalogItem {
  id: string;
  name: string;
  searchQuery: string;
  category:
    | "Vegetables"
    | "Dairy & Protein"
    | "Grains & Dal"
    | "Spices & Herbs"
    | "Oils & Condiments"
    | "Fruits & Nuts";
  packSize: string;
  blinkitPrice: number;
  zeptoPrice: number;
  synonyms: string[];
}

export interface ComparedGroceryItem {
  name: string;
  displayName: string;
  searchQuery: string;
  packSize: string;
  quantity: number;
  category: string;
  blinkitUnitPrice: number;
  zeptoUnitPrice: number;
  blinkitTotal: number;
  zeptoTotal: number;
  cheaperStore: QuickCommerceStore | "tie";
  savingsPerUnit: number;
  blinkitUrl: string;
  zeptoUrl: string;
  source: "catalog" | "ai" | "estimate";
}

export interface CartComparisonSummary {
  itemCount: number;
  totalUnits: number;
  blinkitSubtotal: number;
  zeptoSubtotal: number;
  blinkitDeliveryFee: number;
  zeptoDeliveryFee: number;
  blinkitGrandTotal: number;
  zeptoGrandTotal: number;
  recommendedStore: QuickCommerceStore | "tie";
  savingsAmount: number;
  splitOptimalTotal: number;
  splitSavingsVsRecommended: number;
  freeDeliveryThreshold: number;
}

export const FREE_DELIVERY_THRESHOLD_INR = 199;
export const BLINKIT_DELIVERY_FEE_INR = 25;
export const ZEPTO_DELIVERY_FEE_INR = 29;

export const GROCERY_CATALOG: GroceryCatalogItem[] = [
  // Dairy & Protein
  {
    id: "paneer",
    name: "Fresh Malai Paneer",
    searchQuery: "fresh paneer 200g",
    category: "Dairy & Protein",
    packSize: "200 g pack",
    blinkitPrice: 92,
    zeptoPrice: 88,
    synonyms: ["paneer", "cottage cheese", "malai paneer"],
  },
  {
    id: "milk",
    name: "Full Cream / Toned Milk",
    searchQuery: "amul milk 500ml",
    category: "Dairy & Protein",
    packSize: "500 ml pouch",
    blinkitPrice: 28,
    zeptoPrice: 27,
    synonyms: ["milk", "doodh", "toned milk", "low fat milk", "skim milk", "cow milk"],
  },
  {
    id: "curd",
    name: "Fresh Dahi / Curd",
    searchQuery: "amul dahi 400g",
    category: "Dairy & Protein",
    packSize: "400 g cup",
    blinkitPrice: 35,
    zeptoPrice: 34,
    synonyms: ["curd", "dahi", "yogurt", "yoghurt", "greek yogurt", "hung curd", "buttermilk", "chaas"],
  },
  {
    id: "butter",
    name: "Amul Butter",
    searchQuery: "amul butter 100g",
    category: "Dairy & Protein",
    packSize: "100 g pack",
    blinkitPrice: 58,
    zeptoPrice: 56,
    synonyms: ["butter", "makhan", "unsalted butter", "salted butter"],
  },
  {
    id: "cream",
    name: "Fresh Cream",
    searchQuery: "amul fresh cream 250ml",
    category: "Dairy & Protein",
    packSize: "250 ml tetrapak",
    blinkitPrice: 68,
    zeptoPrice: 66,
    synonyms: ["fresh cream", "cream", "malai", "heavy cream"],
  },
  {
    id: "eggs",
    name: "Farm Fresh Eggs",
    searchQuery: "eggs 6 pieces",
    category: "Dairy & Protein",
    packSize: "6 pcs tray",
    blinkitPrice: 56,
    zeptoPrice: 54,
    synonyms: ["egg", "eggs", "egg whites", "anda", "boiled egg"],
  },
  {
    id: "chicken",
    name: "Chicken Breast / Curry Cut",
    searchQuery: "fresh chicken breast 500g",
    category: "Dairy & Protein",
    packSize: "500 g pack",
    blinkitPrice: 215,
    zeptoPrice: 225,
    synonyms: ["chicken", "chicken breast", "chicken curry cut", "boneless chicken"],
  },
  {
    id: "fish",
    name: "Fresh Rohu / Basa Fillet",
    searchQuery: "fresh fish fillet 500g",
    category: "Dairy & Protein",
    packSize: "500 g pack",
    blinkitPrice: 289,
    zeptoPrice: 279,
    synonyms: ["fish", "rohu", "basa", "salmon", "fish fillet"],
  },
  {
    id: "tofu",
    name: "Firm Soy Tofu",
    searchQuery: "soya tofu 200g",
    category: "Dairy & Protein",
    packSize: "200 g pack",
    blinkitPrice: 65,
    zeptoPrice: 62,
    synonyms: ["tofu", "soya paneer"],
  },

  // Vegetables
  {
    id: "onion",
    name: "Fresh Red Onions (Pyaz)",
    searchQuery: "onion 1kg",
    category: "Vegetables",
    packSize: "1 kg",
    blinkitPrice: 44,
    zeptoPrice: 42,
    synonyms: ["onion", "onions", "pyaz", "red onion", "shallots", "spring onion"],
  },
  {
    id: "tomato",
    name: "Desi / Hybrid Tomatoes (Tamatar)",
    searchQuery: "tomato 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 32,
    zeptoPrice: 34,
    synonyms: ["tomato", "tomatoes", "tamatar", "cherry tomatoes", "tomato puree"],
  },
  {
    id: "potato",
    name: "Fresh Potatoes (Aloo)",
    searchQuery: "potato 1kg",
    category: "Vegetables",
    packSize: "1 kg",
    blinkitPrice: 38,
    zeptoPrice: 36,
    synonyms: ["potato", "potatoes", "aloo", "baby potatoes"],
  },
  {
    id: "ginger-garlic",
    name: "Ginger & Garlic Combo / Paste",
    searchQuery: "ginger garlic 200g",
    category: "Vegetables",
    packSize: "200 g / paste",
    blinkitPrice: 48,
    zeptoPrice: 45,
    synonyms: ["ginger & garlic", "ginger garlic", "ginger garlic paste", "adrak lehsun"],
  },
  {
    id: "ginger",
    name: "Fresh Ginger (Adrak)",
    searchQuery: "ginger 100g",
    category: "Vegetables",
    packSize: "100 g",
    blinkitPrice: 26,
    zeptoPrice: 24,
    synonyms: ["ginger", "adrak"],
  },
  {
    id: "garlic",
    name: "Fresh Garlic (Lehsun)",
    searchQuery: "garlic 200g",
    category: "Vegetables",
    packSize: "200 g",
    blinkitPrice: 46,
    zeptoPrice: 49,
    synonyms: ["garlic", "lehsun", "garlic cloves"],
  },
  {
    id: "spinach",
    name: "Fresh Spinach (Palak)",
    searchQuery: "palak spinach 250g",
    category: "Vegetables",
    packSize: "250 g bunch",
    blinkitPrice: 24,
    zeptoPrice: 22,
    synonyms: ["spinach", "palak", "baby spinach"],
  },
  {
    id: "green-peas",
    name: "Green Peas (Matar)",
    searchQuery: "green peas 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 68,
    zeptoPrice: 64,
    synonyms: ["green peas", "peas", "matar", "frozen peas"],
  },
  {
    id: "capsicum",
    name: "Green Bell Pepper / Capsicum",
    searchQuery: "green capsicum 250g",
    category: "Vegetables",
    packSize: "250 g",
    blinkitPrice: 32,
    zeptoPrice: 30,
    synonyms: ["capsicum", "bell pepper", "bell peppers", "shimla mirch"],
  },
  {
    id: "cauliflower",
    name: "Fresh Cauliflower (Phool Gobhi)",
    searchQuery: "cauliflower 1 pc",
    category: "Vegetables",
    packSize: "1 medium (~500g)",
    blinkitPrice: 45,
    zeptoPrice: 48,
    synonyms: ["cauliflower", "gobhi", "gobi", "phool gobhi"],
  },
  {
    id: "lauki",
    name: "Bottle Gourd (Lauki / Dudhi)",
    searchQuery: "bottle gourd lauki",
    category: "Vegetables",
    packSize: "1 pc (~500g)",
    blinkitPrice: 34,
    zeptoPrice: 31,
    synonyms: ["lauki", "bottle gourd", "dudhi", "ghiya"],
  },
  {
    id: "carrot",
    name: "Fresh Red / Orange Carrots (Gajar)",
    searchQuery: "carrot 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 35,
    zeptoPrice: 33,
    synonyms: ["carrot", "carrots", "gajar"],
  },
  {
    id: "cucumber",
    name: "Green Cucumber (Kheera)",
    searchQuery: "cucumber 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 30,
    zeptoPrice: 28,
    synonyms: ["cucumber", "kheera", "kakdi"],
  },
  {
    id: "broccoli",
    name: "Fresh Broccoli",
    searchQuery: "broccoli floret",
    category: "Vegetables",
    packSize: "1 pc (~300g)",
    blinkitPrice: 64,
    zeptoPrice: 59,
    synonyms: ["broccoli"],
  },
  {
    id: "mushroom",
    name: "Button Mushrooms",
    searchQuery: "button mushroom 200g",
    category: "Vegetables",
    packSize: "200 g pack",
    blinkitPrice: 52,
    zeptoPrice: 49,
    synonyms: ["mushroom", "mushrooms", "button mushroom"],
  },
  {
    id: "bhindi",
    name: "Lady Finger / Okra (Bhindi)",
    searchQuery: "bhindi 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 42,
    zeptoPrice: 39,
    synonyms: ["bhindi", "okra", "lady finger"],
  },
  {
    id: "french-beans",
    name: "French Green Beans",
    searchQuery: "french beans 250g",
    category: "Vegetables",
    packSize: "250 g",
    blinkitPrice: 34,
    zeptoPrice: 32,
    synonyms: ["beans", "french beans", "green beans"],
  },
  {
    id: "beetroot",
    name: "Fresh Beetroot (Chukandar)",
    searchQuery: "beetroot 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 32,
    zeptoPrice: 34,
    synonyms: ["beetroot", "chukandar"],
  },
  {
    id: "pumpkin",
    name: "Yellow Pumpkin (Kaddu)",
    searchQuery: "yellow pumpkin 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 32,
    zeptoPrice: 30,
    synonyms: ["pumpkin", "kaddu"],
  },
  {
    id: "sweet-potato",
    name: "Sweet Potato (Shakarkandi)",
    searchQuery: "sweet potato 500g",
    category: "Vegetables",
    packSize: "500 g",
    blinkitPrice: 44,
    zeptoPrice: 46,
    synonyms: ["sweet potato", "shakarkandi"],
  },
  {
    id: "coriander",
    name: "Fresh Coriander Leaves (Dhaniya)",
    searchQuery: "fresh coriander leaves 100g",
    category: "Spices & Herbs",
    packSize: "100 g bunch",
    blinkitPrice: 18,
    zeptoPrice: 16,
    synonyms: ["coriander", "coriander leaves", "cilantro", "dhaniya", "hara dhaniya"],
  },
  {
    id: "mint",
    name: "Fresh Mint Leaves (Pudina)",
    searchQuery: "mint leaves pudina 100g",
    category: "Spices & Herbs",
    packSize: "100 g bunch",
    blinkitPrice: 19,
    zeptoPrice: 17,
    synonyms: ["mint", "mint leaves", "pudina"],
  },
  {
    id: "green-chili",
    name: "Green Chillies (Hari Mirch)",
    searchQuery: "green chilli 100g",
    category: "Vegetables",
    packSize: "100 g",
    blinkitPrice: 16,
    zeptoPrice: 15,
    synonyms: ["green chili", "green chilli", "green chillies", "hari mirch", "chili", "chilli"],
  },
  {
    id: "curry-leaves",
    name: "Fresh Curry Leaves (Kadi Patta)",
    searchQuery: "curry leaves 50g",
    category: "Spices & Herbs",
    packSize: "50 g pack",
    blinkitPrice: 15,
    zeptoPrice: 14,
    synonyms: ["curry leaves", "kadi patta"],
  },
  {
    id: "lemon",
    name: "Fresh Lemons (Nimbu)",
    searchQuery: "lemon 4 pcs",
    category: "Vegetables",
    packSize: "4 pcs",
    blinkitPrice: 24,
    zeptoPrice: 22,
    synonyms: ["lemon", "lemons", "lime", "nimbu", "lemon juice"],
  },

  // Grains & Dal
  {
    id: "basmati-rice",
    name: "Aged Basmati Rice",
    searchQuery: "india gate basmati rice 1kg",
    category: "Grains & Dal",
    packSize: "1 kg pack",
    blinkitPrice: 138,
    zeptoPrice: 134,
    synonyms: ["basmati rice", "rice", "chawal", "brown rice", "sona masoori"],
  },
  {
    id: "poha",
    name: "Thick Flattened Rice (Poha)",
    searchQuery: "poha 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 44,
    zeptoPrice: 41,
    synonyms: ["poha", "flattened rice"],
  },
  {
    id: "oats",
    name: "Rolled / Steel-Cut Oats",
    searchQuery: "quaker rolled oats 1kg",
    category: "Grains & Dal",
    packSize: "1 kg pack",
    blinkitPrice: 185,
    zeptoPrice: 179,
    synonyms: ["oats", "rolled oats", "oatmeal", "daliya"],
  },
  {
    id: "daliya",
    name: "Broken Wheat Daliya",
    searchQuery: "wheat daliya 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 46,
    zeptoPrice: 44,
    synonyms: ["daliya", "broken wheat", "wheat daliya"],
  },
  {
    id: "atta",
    name: "Whole Wheat Atta (Chakki Fresh)",
    searchQuery: "aashirvaad atta 5kg",
    category: "Grains & Dal",
    packSize: "5 kg bag",
    blinkitPrice: 249,
    zeptoPrice: 242,
    synonyms: ["atta", "whole wheat flour", "wheat flour", "roti", "chapati", "phulka"],
  },
  {
    id: "besan",
    name: "Chana Besan (Gram Flour)",
    searchQuery: "tata sampann besan 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 68,
    zeptoPrice: 65,
    synonyms: ["besan", "gram flour", "chickpea flour"],
  },
  {
    id: "suji",
    name: "Bombay Rava / Suji (Semolina)",
    searchQuery: "suji rava 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 42,
    zeptoPrice: 40,
    synonyms: ["suji", "rava", "semolina", "sooji"],
  },
  {
    id: "moong-dal",
    name: "Yellow Moong Dal",
    searchQuery: "yellow moong dal 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 78,
    zeptoPrice: 74,
    synonyms: ["moong dal", "green moong", "yellow moong", "split moong", "lentils"],
  },
  {
    id: "toor-dal",
    name: "Toor / Arhar Dal",
    searchQuery: "toor dal 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 92,
    zeptoPrice: 89,
    synonyms: ["toor dal", "arhar dal", "lentils (dal)", "dal", "masoor dal", "chana dal"],
  },
  {
    id: "rajma",
    name: "Red Kidney Beans (Rajma)",
    searchQuery: "rajma 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 89,
    zeptoPrice: 86,
    synonyms: ["rajma", "kidney beans"],
  },
  {
    id: "chana",
    name: "Kabuli Chana / Chickpeas",
    searchQuery: "kabuli chana 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 88,
    zeptoPrice: 85,
    synonyms: ["chana", "chickpeas", "kabuli chana", "kala chana", "chole"],
  },
  {
    id: "sprouts",
    name: "Mixed Moong Sprouts",
    searchQuery: "moong sprouts 200g",
    category: "Grains & Dal",
    packSize: "200 g pack",
    blinkitPrice: 36,
    zeptoPrice: 35,
    synonyms: ["sprouts", "moong sprouts"],
  },
  {
    id: "quinoa",
    name: "White Quinoa",
    searchQuery: "quinoa 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 165,
    zeptoPrice: 158,
    synonyms: ["quinoa"],
  },
  {
    id: "ragi-flour",
    name: "Ragi (Nachni) Flour",
    searchQuery: "ragi flour 500g",
    category: "Grains & Dal",
    packSize: "500 g pack",
    blinkitPrice: 54,
    zeptoPrice: 52,
    synonyms: ["ragi", "ragi flour", "nachni", "millet flour"],
  },
  {
    id: "bread",
    name: "Whole Wheat Brown Bread",
    searchQuery: "brown bread 400g",
    category: "Grains & Dal",
    packSize: "400 g loaf",
    blinkitPrice: 48,
    zeptoPrice: 45,
    synonyms: ["bread", "brown bread", "whole wheat bread", "pav"],
  },

  // Spices & Herbs
  {
    id: "cumin",
    name: "Cumin Seeds (Jeera)",
    searchQuery: "jeera cumin seeds 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 58,
    zeptoPrice: 55,
    synonyms: ["cumin", "cumin seeds", "jeera", "cumin powder"],
  },
  {
    id: "turmeric",
    name: "Turmeric Powder (Haldi)",
    searchQuery: "turmeric powder 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 38,
    zeptoPrice: 36,
    synonyms: ["turmeric", "turmeric powder", "haldi"],
  },
  {
    id: "red-chili-powder",
    name: "Kashmiri Red Chilli Powder",
    searchQuery: "kashmiri red chilli powder 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 74,
    zeptoPrice: 71,
    synonyms: ["red chili", "red chilli", "lal mirch", "kashmiri chilli", "chilli powder"],
  },
  {
    id: "garam-masala",
    name: "Garam Masala",
    searchQuery: "garam masala 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 79,
    zeptoPrice: 76,
    synonyms: ["garam masala", "kitchen king masala", "sabzi masala"],
  },
  {
    id: "kasuri-methi",
    name: "Kasuri Methi (Dried Fenugreek)",
    searchQuery: "kasuri methi 50g",
    category: "Spices & Herbs",
    packSize: "50 g pack",
    blinkitPrice: 38,
    zeptoPrice: 35,
    synonyms: ["kasuri methi", "kasoori methi", "dried fenugreek"],
  },
  {
    id: "coriander-powder",
    name: "Coriander Powder (Dhaniya)",
    searchQuery: "coriander powder 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 36,
    zeptoPrice: 34,
    synonyms: ["coriander powder", "dhaniya powder"],
  },
  {
    id: "hing",
    name: "Asafoetida (Hing)",
    searchQuery: "hing asafoetida 50g",
    category: "Spices & Herbs",
    packSize: "50 g jar",
    blinkitPrice: 68,
    zeptoPrice: 65,
    synonyms: ["hing", "asafoetida"],
  },
  {
    id: "mustard-seeds",
    name: "Mustard Seeds (Rai / Sarson)",
    searchQuery: "mustard seeds rai 100g",
    category: "Spices & Herbs",
    packSize: "100 g pack",
    blinkitPrice: 28,
    zeptoPrice: 27,
    synonyms: ["mustard seeds", "rai", "sarson"],
  },
  {
    id: "black-pepper",
    name: "Black Pepper Powder / Whole",
    searchQuery: "black pepper powder 50g",
    category: "Spices & Herbs",
    packSize: "50 g pack",
    blinkitPrice: 64,
    zeptoPrice: 61,
    synonyms: ["black pepper", "pepper", "kali mirch"],
  },
  {
    id: "cardamom",
    name: "Green Cardamom (Elaichi)",
    searchQuery: "green cardamom elaichi 50g",
    category: "Spices & Herbs",
    packSize: "50 g pack",
    blinkitPrice: 125,
    zeptoPrice: 119,
    synonyms: ["cardamom", "elaichi", "green cardamom"],
  },

  // Oils & Condiments
  {
    id: "desi-ghee",
    name: "Pure Cow Desi Ghee",
    searchQuery: "amul cow ghee 500ml",
    category: "Oils & Condiments",
    packSize: "500 ml jar",
    blinkitPrice: 335,
    zeptoPrice: 329,
    synonyms: ["desi ghee", "ghee", "cow ghee"],
  },
  {
    id: "mustard-oil",
    name: "Kachi Ghani Mustard Oil",
    searchQuery: "fortune mustard oil 1l",
    category: "Oils & Condiments",
    packSize: "1 L bottle",
    blinkitPrice: 162,
    zeptoPrice: 158,
    synonyms: ["mustard oil", "sarson oil", "sarson ka tel"],
  },
  {
    id: "olive-oil",
    name: "Extra Virgin / Pomace Olive Oil",
    searchQuery: "olive oil 500ml",
    category: "Oils & Condiments",
    packSize: "500 ml bottle",
    blinkitPrice: 449,
    zeptoPrice: 435,
    synonyms: ["olive oil", "extra virgin olive oil"],
  },
  {
    id: "cooking-oil",
    name: "Sunflower / Groundnut Cooking Oil",
    searchQuery: "sunflower cooking oil 1l",
    category: "Oils & Condiments",
    packSize: "1 L pouch",
    blinkitPrice: 144,
    zeptoPrice: 139,
    synonyms: ["cooking oil", "sunflower oil", "groundnut oil", "vegetable oil", "refined oil", "oil"],
  },
  {
    id: "salt",
    name: "Tata Salt / Pink Rock Salt",
    searchQuery: "tata salt 1kg",
    category: "Oils & Condiments",
    packSize: "1 kg pack",
    blinkitPrice: 28,
    zeptoPrice: 27,
    synonyms: ["salt", "namak", "rock salt", "sendha namak", "pink salt"],
  },
  {
    id: "soy-sauce",
    name: "Soy Sauce",
    searchQuery: "chings soy sauce 200g",
    category: "Oils & Condiments",
    packSize: "200 g bottle",
    blinkitPrice: 48,
    zeptoPrice: 45,
    synonyms: ["soy sauce", "soya sauce"],
  },
  {
    id: "honey",
    name: "Pure Honey",
    searchQuery: "dabur honey 250g",
    category: "Oils & Condiments",
    packSize: "250 g jar",
    blinkitPrice: 118,
    zeptoPrice: 112,
    synonyms: ["honey", "shahad"],
  },

  // Fruits & Nuts
  {
    id: "banana",
    name: "Fresh Bananas (Kela)",
    searchQuery: "banana 6 pcs",
    category: "Fruits & Nuts",
    packSize: "6 pcs (~600g)",
    blinkitPrice: 39,
    zeptoPrice: 36,
    synonyms: ["banana", "bananas", "kela"],
  },
  {
    id: "apple",
    name: "Shimla / Royal Gala Apples",
    searchQuery: "apple 4 pcs",
    category: "Fruits & Nuts",
    packSize: "4 pcs (~500g)",
    blinkitPrice: 118,
    zeptoPrice: 114,
    synonyms: ["apple", "apples", "seb"],
  },
  {
    id: "coconut-water",
    name: "Tender Coconut Water",
    searchQuery: "tender coconut water 200ml",
    category: "Fruits & Nuts",
    packSize: "200 ml / 1 coconut",
    blinkitPrice: 52,
    zeptoPrice: 49,
    synonyms: ["coconut water", "nariyal pani", "tender coconut"],
  },
  {
    id: "almonds",
    name: "California Almonds (Badam)",
    searchQuery: "almonds badam 200g",
    category: "Fruits & Nuts",
    packSize: "200 g pack",
    blinkitPrice: 215,
    zeptoPrice: 205,
    synonyms: ["almonds", "badam", "soaked almonds"],
  },
  {
    id: "walnuts",
    name: "Walnut Kernels (Akhrot)",
    searchQuery: "walnuts akhrot 100g",
    category: "Fruits & Nuts",
    packSize: "100 g pack",
    blinkitPrice: 149,
    zeptoPrice: 142,
    synonyms: ["walnuts", "walnut", "akhrot"],
  },
  {
    id: "chia-flax",
    name: "Chia / Flax Seeds",
    searchQuery: "chia seeds 150g",
    category: "Fruits & Nuts",
    packSize: "150 g pack",
    blinkitPrice: 99,
    zeptoPrice: 94,
    synonyms: ["chia seeds", "flax seeds", "alsi", "pumpkin seeds"],
  },
  {
    id: "cashews",
    name: "Whole Cashews (Kaju)",
    searchQuery: "cashews kaju 100g",
    category: "Fruits & Nuts",
    packSize: "100 g pack",
    blinkitPrice: 124,
    zeptoPrice: 119,
    synonyms: ["cashew", "cashews", "kaju"],
  },
  {
    id: "peanuts",
    name: "Raw Peanuts (Moongfali)",
    searchQuery: "raw peanuts 250g",
    category: "Fruits & Nuts",
    packSize: "250 g pack",
    blinkitPrice: 52,
    zeptoPrice: 49,
    synonyms: ["peanuts", "peanut", "moongfali", "roasted peanuts"],
  },
];

export function buildBlinkitSearchUrl(query: string): string {
  const clean = query.trim();
  return `https://blinkit.com/s/?q=${encodeURIComponent(clean)}`;
}

export function buildZeptoSearchUrl(query: string): string {
  const clean = query.trim();
  return `https://www.zeptonow.com/search?query=${encodeURIComponent(clean)}`;
}

/**
 * Strips leading quantities, units, and preparation notes from a recipe ingredient string
 * so catalog lookup & Blinkit/Zepto search work cleanly.
 * Example: "200 g Fresh Paneer (cubed)" -> "Fresh Paneer"
 */
export function cleanIngredientSearchName(rawIngredient: string): string {
  let cleaned = rawIngredient
    .replace(/\([^)]*\)/g, " ")
    .replace(/[-–—].*$/, " ")
    .replace(/,.*$/, " ")
    .trim();

  // Remove leading numbers/fractions and units (repeatedly in case of "1/2 cup chopped")
  cleaned = cleaned.replace(
    /^\s*(?:~|approx\.?|about)?\s*(?:\d+(?:[.,/]\d+)?|\d+\s*-\s*\d+)\s*(?:kg|g|gm|gms|grams?|ml|l|ltr|liters?|litres?|tbsp|tsp|tablespoons?|teaspoons?|cups?|pcs?|pieces?|cloves?|inch|inches|pinch|handful|small|medium|large|bunch|sprigs?|drops?|slices?)?\b/i,
    ""
  );
  cleaned = cleaned.replace(
    /^\s*(?:of|finely|freshly|chopped|sliced|diced|grated|minced|crushed|peeled|boiled|cooked|roasted|soaked|warm|cold|optional|for tempering|for garnish)\b\s*/gi,
    ""
  );

  cleaned = cleaned.replace(/\s+/g, " ").trim();
  return cleaned || rawIngredient.trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeTerm(haystack: string, term: string): boolean {
  const cleanTerm = term.trim().toLowerCase();
  if (!cleanTerm) return false;
  const pattern = new RegExp(`(^|\\b)${escapeRegex(cleanTerm)}(\\b|$)`, "i");
  return pattern.test(haystack);
}

export function findCatalogMatch(rawName: string): GroceryCatalogItem | null {
  const normalized = cleanIngredientSearchName(rawName).toLowerCase();
  const fullLower = rawName.toLowerCase();

  // Exact synonym / name match first
  for (const item of GROCERY_CATALOG) {
    if (
      item.name.toLowerCase() === normalized ||
      item.synonyms.some((syn) => normalized === syn || fullLower === syn)
    ) {
      return item;
    }
  }

  // Whole-word longest-synonym match (avoids "buckwheat flour" matching "wheat flour")
  let bestMatch: { item: GroceryCatalogItem; score: number } | null = null;
  for (const item of GROCERY_CATALOG) {
    for (const syn of item.synonyms) {
      if (containsWholeTerm(normalized, syn) || containsWholeTerm(fullLower, syn)) {
        const score = syn.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { item, score };
        }
      }
    }
  }
  return bestMatch ? bestMatch.item : null;
}

/** Deterministic price fallback when an item isn't in the static catalog */
function deterministicFallbackPrices(cleanName: string): {
  packSize: string;
  blinkitPrice: number;
  zeptoPrice: number;
  category: string;
} {
  let hash = 0;
  for (let i = 0; i < cleanName.length; i++) {
    hash = (hash * 31 + cleanName.charCodeAt(i)) % 997;
  }
  const lower = cleanName.toLowerCase();

  if (/masala|powder|seed|spice|herb|elaichi|clove|cinnamon|dalchini|tej patta/.test(lower)) {
    const base = 42 + (hash % 36);
    return {
      packSize: "100 g pack",
      blinkitPrice: base + (hash % 2 === 0 ? 2 : 0),
      zeptoPrice: base + (hash % 2 === 1 ? 3 : 0),
      category: "Spices & Herbs",
    };
  }
  if (/oil|ghee|sauce|vinegar|honey|paste/.test(lower)) {
    const base = 95 + (hash % 70);
    return {
      packSize: "250 ml / 200 g",
      blinkitPrice: base + (hash % 2 === 0 ? 4 : 0),
      zeptoPrice: base + (hash % 2 === 1 ? 5 : 0),
      category: "Oils & Condiments",
    };
  }
  if (/chicken|mutton|fish|prawn|meat|cheese|paneer/.test(lower)) {
    const base = 110 + (hash % 120);
    return {
      packSize: "250 g pack",
      blinkitPrice: base + (hash % 2 === 0 ? 5 : 0),
      zeptoPrice: base + (hash % 2 === 1 ? 6 : 0),
      category: "Dairy & Protein",
    };
  }
  if (/dal|rice|atta|flour|oats|millet|beans|quinoa/.test(lower)) {
    const base = 68 + (hash % 55);
    return {
      packSize: "500 g pack",
      blinkitPrice: base + (hash % 2 === 0 ? 3 : 0),
      zeptoPrice: base + (hash % 2 === 1 ? 4 : 0),
      category: "Grains & Dal",
    };
  }

  const base = 34 + (hash % 35);
  return {
    packSize: "250 g–500 g",
    blinkitPrice: base + (hash % 2 === 0 ? 2 : 0),
    zeptoPrice: base + (hash % 2 === 1 ? 3 : 0),
    category: "Vegetables",
  };
}

export function compareGroceryItem(
  rawName: string,
  quantity: number = 1,
  aiOverride?: {
    packSize?: string;
    blinkitPrice?: number;
    zeptoPrice?: number;
    searchQuery?: string;
    category?: string;
  }
): ComparedGroceryItem {
  const safeQty = Math.max(1, Math.min(20, Math.round(quantity || 1)));
  const cleaned = cleanIngredientSearchName(rawName);
  const catalogMatch = findCatalogMatch(rawName);

  const displayName = catalogMatch ? catalogMatch.name : cleaned;
  const searchQuery = aiOverride?.searchQuery || (catalogMatch ? catalogMatch.searchQuery : cleaned);
  const packSize =
    aiOverride?.packSize ||
    catalogMatch?.packSize ||
    deterministicFallbackPrices(cleaned).packSize;

  let blinkitUnitPrice: number;
  let zeptoUnitPrice: number;
  let category: string;
  let source: ComparedGroceryItem["source"];

  if (catalogMatch) {
    blinkitUnitPrice = catalogMatch.blinkitPrice;
    zeptoUnitPrice = catalogMatch.zeptoPrice;
    category = catalogMatch.category;
    source = "catalog";
  } else if (
    aiOverride &&
    typeof aiOverride.blinkitPrice === "number" &&
    typeof aiOverride.zeptoPrice === "number" &&
    aiOverride.blinkitPrice > 0 &&
    aiOverride.zeptoPrice > 0
  ) {
    blinkitUnitPrice = Math.round(aiOverride.blinkitPrice);
    zeptoUnitPrice = Math.round(aiOverride.zeptoPrice);
    category = aiOverride.category || "Grocery";
    source = "ai";
  } else {
    const fallback = deterministicFallbackPrices(cleaned);
    blinkitUnitPrice = fallback.blinkitPrice;
    zeptoUnitPrice = fallback.zeptoPrice;
    category = fallback.category;
    source = "estimate";
  }

  const blinkitTotal = blinkitUnitPrice * safeQty;
  const zeptoTotal = zeptoUnitPrice * safeQty;
  const diff = blinkitTotal - zeptoTotal;
  const cheaperStore: ComparedGroceryItem["cheaperStore"] =
    diff > 0 ? "zepto" : diff < 0 ? "blinkit" : "tie";

  return {
    name: rawName,
    displayName,
    searchQuery,
    packSize,
    quantity: safeQty,
    category,
    blinkitUnitPrice,
    zeptoUnitPrice,
    blinkitTotal,
    zeptoTotal,
    cheaperStore,
    savingsPerUnit: Math.abs(blinkitUnitPrice - zeptoUnitPrice),
    blinkitUrl: buildBlinkitSearchUrl(searchQuery),
    zeptoUrl: buildZeptoSearchUrl(searchQuery),
    source,
  };
}

export function buildCartComparisonSummary(
  items: ComparedGroceryItem[]
): CartComparisonSummary {
  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  const blinkitSubtotal = items.reduce((sum, i) => sum + i.blinkitTotal, 0);
  const zeptoSubtotal = items.reduce((sum, i) => sum + i.zeptoTotal, 0);

  const blinkitDeliveryFee =
    items.length === 0 || blinkitSubtotal >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : BLINKIT_DELIVERY_FEE_INR;
  const zeptoDeliveryFee =
    items.length === 0 || zeptoSubtotal >= FREE_DELIVERY_THRESHOLD_INR
      ? 0
      : ZEPTO_DELIVERY_FEE_INR;

  const blinkitGrandTotal = blinkitSubtotal + blinkitDeliveryFee;
  const zeptoGrandTotal = zeptoSubtotal + zeptoDeliveryFee;

  const recommendedStore: CartComparisonSummary["recommendedStore"] =
    blinkitGrandTotal < zeptoGrandTotal
      ? "blinkit"
      : zeptoGrandTotal < blinkitGrandTotal
      ? "zepto"
      : "tie";

  const savingsAmount = Math.abs(blinkitGrandTotal - zeptoGrandTotal);
  const splitOptimalTotal = items.reduce(
    (sum, i) => sum + Math.min(i.blinkitTotal, i.zeptoTotal),
    0
  );
  const recommendedSubtotal =
    recommendedStore === "blinkit" ? blinkitSubtotal : zeptoSubtotal;

  return {
    itemCount: items.length,
    totalUnits,
    blinkitSubtotal,
    zeptoSubtotal,
    blinkitDeliveryFee,
    zeptoDeliveryFee,
    blinkitGrandTotal,
    zeptoGrandTotal,
    recommendedStore,
    savingsAmount,
    splitOptimalTotal,
    splitSavingsVsRecommended: Math.max(0, recommendedSubtotal - splitOptimalTotal),
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD_INR,
  };
}

/**
 * Checks whether a recipe ingredient is missing from the user's available pantry list.
 * Common staples like water and salt are not flagged missing unless user checks them manually.
 */
export function isIngredientMissingFromPantry(
  recipeIngredientName: string,
  pantryItems: string[],
  cookingOil?: string
): boolean {
  const lowerIng = cleanIngredientSearchName(recipeIngredientName).toLowerCase();
  if (!lowerIng || /\bwater\b|\bpani\b|\bice\b/.test(lowerIng)) {
    return false;
  }

  const allPantry = [
    ...pantryItems,
    ...(cookingOil ? [cookingOil] : []),
  ].map((p) => p.toLowerCase().trim());

  // Direct substring match either way
  for (const pantry of allPantry) {
    if (!pantry) continue;
    if (lowerIng.includes(pantry) || pantry.includes(lowerIng)) {
      return false;
    }
    // Word overlap match (e.g. "Ginger & Garlic" vs "Fresh Ginger" / "Garlic Paste")
    const ingWords = lowerIng.split(/[\s,&/]+/).filter((w) => w.length >= 3);
    const pantryWords = pantry.split(/[\s,&/]+/).filter((w) => w.length >= 3);
    if (ingWords.some((iw) => pantryWords.some((pw) => iw === pw || iw.includes(pw) || pw.includes(iw)))) {
      return false;
    }
  }

  // Also check catalog synonyms overlap (e.g. pantry has "Pyaz", recipe says "Onions")
  const ingCatalog = findCatalogMatch(recipeIngredientName);
  if (ingCatalog) {
    for (const pantry of allPantry) {
      const pantryCatalog = findCatalogMatch(pantry);
      if (pantryCatalog && pantryCatalog.id === ingCatalog.id) {
        return false;
      }
    }
  }

  return true;
}
