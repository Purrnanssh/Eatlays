// Fallback Minute Man catalog used when the backend database has not been seeded yet.
export const FALLBACK_MINUTEMAN_CATEGORIES = [
  {
    "_id": "mm-cat-dairy-bread-eggs",
    "name": "Dairy, Bread & Eggs",
    "slug": "dairy-bread-eggs",
    "description": "Fresh milk, brown bread, butter, paneer and daily dairy staples",
    "icon": "Milk",
    "image": "/images/minuteman-categories/dairy-bread-eggs.png",
    "displayOrder": 1,
    "isActive": true
  },
  {
    "_id": "mm-cat-fruits-vegetables",
    "name": "Fruits & Vegetables",
    "slug": "fruits-vegetables",
    "description": "Fresh seasonal fruits, bananas, apples and crisp leafy greens",
    "icon": "Apple",
    "image": "/images/minuteman-categories/fruits-vegetables.png",
    "displayOrder": 2,
    "isActive": true
  },
  {
    "_id": "mm-cat-cold-drinks-juices",
    "name": "Cold Drinks & Juices",
    "slug": "cold-drinks-juices",
    "description": "Chilled sodas, packaged fruit juices, mineral water and energy drinks",
    "icon": "CupSoda",
    "image": "/images/minuteman-categories/cold-drinks-juices.png",
    "displayOrder": 3,
    "isActive": true
  },
  {
    "_id": "mm-cat-snacks-munchies",
    "name": "Snacks & Munchies",
    "slug": "snacks-munchies",
    "description": "Crisps, namkeen, bhujia, chips and roasted popcorn",
    "icon": "Cookie",
    "image": "/images/minuteman-categories/snacks-munchies.png",
    "displayOrder": 4,
    "isActive": true
  },
  {
    "_id": "mm-cat-breakfast-instant-food",
    "name": "Breakfast & Instant Food",
    "slug": "breakfast-instant-food",
    "description": "Instant noodles, cup ramen, corn flakes and quick-cook oats",
    "icon": "Flame",
    "image": "/images/minuteman-categories/breakfast-instant-food.png",
    "displayOrder": 5,
    "isActive": true
  },
  {
    "_id": "mm-cat-sweet-tooth",
    "name": "Sweet Tooth",
    "slug": "sweet-tooth",
    "description": "Chocolates, ice creams, wafers and midnight dessert cravings",
    "icon": "Candy",
    "image": "/images/minuteman-categories/sweet-tooth.png",
    "displayOrder": 6,
    "isActive": true
  },
  {
    "_id": "mm-cat-bakery-biscuits",
    "name": "Bakery & Biscuits",
    "slug": "bakery-biscuits",
    "description": "Cream cookies, digestive oats biscuits, butter cookies and rusks",
    "icon": "Package",
    "image": "/images/minuteman-categories/bakery-biscuits.png",
    "displayOrder": 7,
    "isActive": true
  },
  {
    "_id": "mm-cat-tea-coffee-milk-drinks",
    "name": "Tea, Coffee & Milk Drinks",
    "slug": "tea-coffee-milk-drinks",
    "description": "Instant coffee, iced lattes, tea packs and malt health drinks",
    "icon": "Coffee",
    "image": "/images/minuteman-categories/tea-coffee-milk-drinks.png",
    "displayOrder": 8,
    "isActive": true
  },
  {
    "_id": "mm-cat-atta-rice-dal",
    "name": "Atta, Rice & Dal",
    "slug": "atta-rice-dal",
    "description": "Whole wheat atta, basmati rice, lentils and pantry grains",
    "icon": "Wheat",
    "image": "/images/minuteman-categories/atta-rice-dal.png",
    "displayOrder": 9,
    "isActive": true
  },
  {
    "_id": "mm-cat-masala-oil-more",
    "name": "Masala, Oil & More",
    "slug": "masala-oil-more",
    "description": "Cooking oils, everyday Indian spices, salt and pantry seasonings",
    "icon": "Sparkles",
    "image": "/images/minuteman-categories/masala-oil-more.png",
    "displayOrder": 10,
    "isActive": true
  },
  {
    "_id": "mm-cat-sauces-spreads",
    "name": "Sauces & Spreads",
    "slug": "sauces-spreads",
    "description": "Tomato ketchup, peanut butter, hazelnut spread and jams",
    "icon": "Utensils",
    "image": "/images/minuteman-categories/sauces-spreads.png",
    "displayOrder": 11,
    "isActive": true
  },
  {
    "_id": "mm-cat-organic-healthy-living",
    "name": "Organic & Healthy Living",
    "slug": "organic-healthy-living",
    "description": "Organic quinoa, raw honey, dry fruits and wholesome superfoods",
    "icon": "Leaf",
    "image": "/images/minuteman-categories/organic-healthy-living.png",
    "displayOrder": 12,
    "isActive": true
  },
  {
    "_id": "mm-cat-pharma-wellness",
    "name": "Pharma & Wellness",
    "slug": "pharma-wellness",
    "description": "Hand sanitizers, herbal syrups, ORS hydration and first-aid care",
    "icon": "HeartPulse",
    "image": "/images/minuteman-categories/pharma-wellness.png",
    "displayOrder": 13,
    "isActive": true
  },
  {
    "_id": "mm-cat-cleaning-essentials",
    "name": "Cleaning Essentials",
    "slug": "cleaning-essentials",
    "description": "Liquid laundry detergents, bathroom cleaners and dishwash gels",
    "icon": "SprayCan",
    "image": "/images/minuteman-categories/cleaning-essentials.png",
    "displayOrder": 14,
    "isActive": true
  },
  {
    "_id": "mm-cat-home-office",
    "name": "Home & Office",
    "slug": "home-office",
    "description": "Notebooks, glue sticks, batteries, tissues and room fresheners",
    "icon": "Bookmark",
    "image": "/images/minuteman-categories/home-office.png",
    "displayOrder": 15,
    "isActive": true
  },
  {
    "_id": "mm-cat-personal-care",
    "name": "Personal Care",
    "slug": "personal-care",
    "description": "Shampoo, bath soaps, toothpaste, deodorants and daily grooming",
    "icon": "Smile",
    "image": "/images/minuteman-categories/personal-care.png",
    "displayOrder": 16,
    "isActive": true
  }
];

export const FALLBACK_MINUTEMAN_HOSTELS = [
  {
    "_id": "mm-bh-1",
    "hostelId": "BH-1",
    "name": "Boys Hostel 1",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-1-block-a",
        "blockId": "BH-1-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-1-block-b",
        "blockId": "BH-1-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-1-block-c",
        "blockId": "BH-1-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-2",
    "hostelId": "BH-2",
    "name": "Boys Hostel 2",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-2-block-a",
        "blockId": "BH-2-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-2-block-b",
        "blockId": "BH-2-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-2-block-c",
        "blockId": "BH-2-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-3",
    "hostelId": "BH-3",
    "name": "Boys Hostel 3",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-3-block-a",
        "blockId": "BH-3-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-3-block-b",
        "blockId": "BH-3-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-3-block-c",
        "blockId": "BH-3-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-4",
    "hostelId": "BH-4",
    "name": "Boys Hostel 4",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-4-block-a",
        "blockId": "BH-4-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-4-block-b",
        "blockId": "BH-4-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-4-block-c",
        "blockId": "BH-4-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-5",
    "hostelId": "BH-5",
    "name": "Boys Hostel 5",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-5-block-a",
        "blockId": "BH-5-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-5-block-b",
        "blockId": "BH-5-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-5-block-c",
        "blockId": "BH-5-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-6",
    "hostelId": "BH-6",
    "name": "Boys Hostel 6",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-6-block-a",
        "blockId": "BH-6-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-6-block-b",
        "blockId": "BH-6-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-6-block-c",
        "blockId": "BH-6-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-7",
    "hostelId": "BH-7",
    "name": "Boys Hostel 7",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-central",
      "locationId": "LOC-CENTRAL",
      "name": "Central Campus Fulfilment Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-7-block-a",
        "blockId": "BH-7-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-7-block-b",
        "blockId": "BH-7-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-7-block-c",
        "blockId": "BH-7-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-8",
    "hostelId": "BH-8",
    "name": "Boys Hostel 8",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-8-block-a",
        "blockId": "BH-8-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-8-block-b",
        "blockId": "BH-8-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-8-block-c",
        "blockId": "BH-8-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-9",
    "hostelId": "BH-9",
    "name": "Boys Hostel 9",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-9-block-a",
        "blockId": "BH-9-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-9-block-b",
        "blockId": "BH-9-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-9-block-c",
        "blockId": "BH-9-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-10",
    "hostelId": "BH-10",
    "name": "Boys Hostel 10",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-10-block-a",
        "blockId": "BH-10-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-10-block-b",
        "blockId": "BH-10-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-10-block-c",
        "blockId": "BH-10-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-11",
    "hostelId": "BH-11",
    "name": "Boys Hostel 11",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-11-block-a",
        "blockId": "BH-11-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-11-block-b",
        "blockId": "BH-11-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-11-block-c",
        "blockId": "BH-11-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-12",
    "hostelId": "BH-12",
    "name": "Boys Hostel 12",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-12-block-a",
        "blockId": "BH-12-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-12-block-b",
        "blockId": "BH-12-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-12-block-c",
        "blockId": "BH-12-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-bh-13",
    "hostelId": "BH-13",
    "name": "Boys Hostel 13",
    "category": "BOYS",
    "inventoryLocationId": {
      "_id": "mm-loc-south",
      "locationId": "LOC-SOUTH",
      "name": "South Campus Hub"
    },
    "blocks": [
      {
        "_id": "mm-bh-13-block-a",
        "blockId": "BH-13-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-bh-13-block-b",
        "blockId": "BH-13-BLOCK-B",
        "name": "Block B"
      },
      {
        "_id": "mm-bh-13-block-c",
        "blockId": "BH-13-BLOCK-C",
        "name": "Block C"
      }
    ]
  },
  {
    "_id": "mm-gh-1",
    "hostelId": "GH-1",
    "name": "Girls Hostel 1",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-1-block-a",
        "blockId": "GH-1-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-1-block-b",
        "blockId": "GH-1-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-2",
    "hostelId": "GH-2",
    "name": "Girls Hostel 2",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-2-block-a",
        "blockId": "GH-2-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-2-block-b",
        "blockId": "GH-2-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-3",
    "hostelId": "GH-3",
    "name": "Girls Hostel 3",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-3-block-a",
        "blockId": "GH-3-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-3-block-b",
        "blockId": "GH-3-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-4",
    "hostelId": "GH-4",
    "name": "Girls Hostel 4",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-4-block-a",
        "blockId": "GH-4-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-4-block-b",
        "blockId": "GH-4-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-5",
    "hostelId": "GH-5",
    "name": "Girls Hostel 5",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-5-block-a",
        "blockId": "GH-5-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-5-block-b",
        "blockId": "GH-5-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-6",
    "hostelId": "GH-6",
    "name": "Girls Hostel 6",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-north-girls",
      "locationId": "LOC-NORTH-GIRLS",
      "name": "North Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-6-block-a",
        "blockId": "GH-6-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-6-block-b",
        "blockId": "GH-6-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-7",
    "hostelId": "GH-7",
    "name": "Girls Hostel 7",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-7-block-a",
        "blockId": "GH-7-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-7-block-b",
        "blockId": "GH-7-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-8",
    "hostelId": "GH-8",
    "name": "Girls Hostel 8",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-8-block-a",
        "blockId": "GH-8-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-8-block-b",
        "blockId": "GH-8-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-9",
    "hostelId": "GH-9",
    "name": "Girls Hostel 9",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-9-block-a",
        "blockId": "GH-9-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-9-block-b",
        "blockId": "GH-9-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-10",
    "hostelId": "GH-10",
    "name": "Girls Hostel 10",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-10-block-a",
        "blockId": "GH-10-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-10-block-b",
        "blockId": "GH-10-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-11",
    "hostelId": "GH-11",
    "name": "Girls Hostel 11",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-11-block-a",
        "blockId": "GH-11-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-11-block-b",
        "blockId": "GH-11-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-gh-12",
    "hostelId": "GH-12",
    "name": "Girls Hostel 12",
    "category": "GIRLS",
    "inventoryLocationId": {
      "_id": "mm-loc-east-girls",
      "locationId": "LOC-EAST-GIRLS",
      "name": "East Girls Campus Depot"
    },
    "blocks": [
      {
        "_id": "mm-gh-12-block-a",
        "blockId": "GH-12-BLOCK-A",
        "name": "Block A"
      },
      {
        "_id": "mm-gh-12-block-b",
        "blockId": "GH-12-BLOCK-B",
        "name": "Block B"
      }
    ]
  },
  {
    "_id": "mm-uni-apt-1",
    "hostelId": "UNI-APT-1",
    "name": "Uni-Apartments Complex",
    "category": "UNIVERSITY_APARTMENT",
    "inventoryLocationId": {
      "_id": "mm-loc-apartments",
      "locationId": "LOC-APARTMENTS",
      "name": "Uni-Apartment Store"
    },
    "blocks": [
      {
        "_id": "mm-uni-apt-1-wing-north",
        "blockId": "UNI-APT-1-WING-NORTH",
        "name": "Wing North"
      },
      {
        "_id": "mm-uni-apt-1-wing-south",
        "blockId": "UNI-APT-1-WING-SOUTH",
        "name": "Wing South"
      },
      {
        "_id": "mm-uni-apt-1-faculty-tower",
        "blockId": "UNI-APT-1-FACULTY-TOWER",
        "name": "Faculty Tower"
      }
    ]
  }
];

export const FALLBACK_MINUTEMAN_PRODUCTS = [
  {
    "_id": "mm-prd-001",
    "productId": "MM-PRD-001",
    "name": "Lay's India's Magic Masala Potato Chips",
    "brand": "Lay's",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Chips & Wafers",
    "sellingPrice": 2500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "58 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Crispy ridged potato chips seasoned with bold Indian masala spices.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776398906000-172.png",
    "availableStock": 55,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-002",
    "productId": "MM-PRD-002",
    "name": "Kurkure Masala Munch Crisps",
    "brand": "Kurkure",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Chips & Wafers",
    "sellingPrice": 2000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "75 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Crunchy puffed corn curls coated in classic chatpata masala.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1780634830965-687.png",
    "availableStock": 60,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-003",
    "productId": "MM-PRD-003",
    "name": "Maggi Double Masala Instant Noodles",
    "brand": "Maggi",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Noodles",
    "sellingPrice": 2000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "95 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Extra-spiced 2-minute instant masala noodles with rich tastemaker.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771553348655-939.png",
    "availableStock": 80,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-004",
    "productId": "MM-PRD-004",
    "name": "Yippee Magic Masala Instant Noodles with Added Veggies",
    "brand": "Sunfeast Yippee!",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Noodles",
    "sellingPrice": 8100,
    "mrp": 9000,
    "unit": "pack",
    "packageSize": "408 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Long, non-sticky round noodle blocks with real dehydrated veggies.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1775218772831-48.png",
    "availableStock": 42,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-005",
    "productId": "MM-PRD-005",
    "name": "Coca-Cola Diet Coke Soft Drink",
    "brand": "Coca-Cola",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Soft Drinks",
    "sellingPrice": 5000,
    "mrp": 0,
    "unit": "can",
    "packageSize": "330 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled",
      "Zero Sugar"
    ],
    "description": "Crisp, zero-sugar refreshing cola served ice-cold in a sleek can.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/83b37878-5b24-469f-819c-3e1390cad7f2.png",
    "availableStock": 48,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-006",
    "productId": "MM-PRD-006",
    "name": "Tata Coffee Grand Classic Instant Coffee",
    "brand": "Tata Coffee",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Coffee",
    "sellingPrice": 12200,
    "mrp": 16000,
    "unit": "pack",
    "packageSize": "45 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Aromatic blend of instant coffee powder and flavour-locked decoction crystals.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/0717e209-175c-4998-bfbf-acdc674d1ae1.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-007",
    "productId": "MM-PRD-007",
    "name": "Bisleri Packaged Water",
    "brand": "Bisleri",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Water",
    "sellingPrice": 2000,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "1 ltr",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Pure, balanced mineral drinking water trusted across India.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/84ba0e86-2197-436b-870e-78029ad232e1.png",
    "availableStock": 100,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-008",
    "productId": "MM-PRD-008",
    "name": "Sting Energy Drink",
    "brand": "Sting",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Energy Drinks",
    "sellingPrice": 2000,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "250 ml",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled"
    ],
    "description": "Electrifying berry-flavoured caffeinated energy beverage.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/e5ee4c8a-19b7-4565-8719-bb65109adcd8.png",
    "availableStock": 75,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-009",
    "productId": "MM-PRD-009",
    "name": "Sunfeast Dark Fantasy Choco Fill Cookies",
    "brand": "Sunfeast",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 3900,
    "mrp": 4000,
    "unit": "pack",
    "packageSize": "69 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Crisp baked golden cookies filled with luscious molten chocolate crème.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785296870947-392.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-010",
    "productId": "MM-PRD-010",
    "name": "Colgate Strong Teeth Anticavity Toothpaste",
    "brand": "Colgate",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Oral Care",
    "sellingPrice": 9900,
    "mrp": 10300,
    "unit": "tube",
    "packageSize": "150 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Amino Shakti calcium-boost toothpaste for stronger enamel and fresh breath.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/03dcee3b-bb97-4d1a-94ed-251e4fb695da.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-011",
    "productId": "MM-PRD-011",
    "name": "Dove Beauty Cream Soap",
    "brand": "Dove",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Bathing Soaps",
    "sellingPrice": 6500,
    "mrp": 0,
    "unit": "piece",
    "packageSize": "100 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Gentle cleansing bar with 1/4 moisturising cream for soft, nourished skin.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9ea34243-476b-4905-a91e-037efc3b483d.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-012",
    "productId": "MM-PRD-012",
    "name": "Classmate Pulse 1 Subject Single Line Notebook",
    "brand": "Classmate",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Notebooks & Diaries",
    "sellingPrice": 7500,
    "mrp": 7600,
    "unit": "book",
    "packageSize": "1 pc",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Spiral single-line 200-page notebook with bright, smooth writing sheets.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5c5e1af8-4964-47de-8045-6bc695d00e18.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-013",
    "productId": "MM-PRD-013",
    "name": "Haldiram's Aloo Bhujia",
    "brand": "Haldiram's",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Bhujia & Mixtures",
    "sellingPrice": 5500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "210 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Authentic crispy potato and gram-flour namkeen spiced with Indian herbs.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/fa54b382-adc4-4918-9633-c39f726e3d1c.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-014",
    "productId": "MM-PRD-014",
    "name": "Britannia Good Day Chunkies Chocochip Cookies",
    "brand": "Britannia",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 8200,
    "mrp": 10000,
    "unit": "pack",
    "packageSize": "2 x 75 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Rich butter cookies loaded with generous real chocolate chunks.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/rc-upload-1778056825358-1899.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-015",
    "productId": "MM-PRD-015",
    "name": "Act II Golden Sizzle Instant Popcorn",
    "brand": "Act II",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Popcorn",
    "sellingPrice": 2900,
    "mrp": 3000,
    "unit": "pack",
    "packageSize": "3 x 35 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Hot buttery golden popcorn ready in 3 minutes for movie & study nights.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/rc-upload-1778243110777-790.png",
    "availableStock": 44,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-016",
    "productId": "MM-PRD-016",
    "name": "Red Bull Curuba Elderflower Energy Drink",
    "brand": "Red Bull",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Energy Drinks",
    "sellingPrice": 12500,
    "mrp": 0,
    "unit": "can",
    "packageSize": "250 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled"
    ],
    "description": "The Green Edition Red Bull with exotic curuba and floral elderflower notes.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/0b409317-37b2-4ae1-bea3-d8a62ab8b796.png",
    "availableStock": 38,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-017",
    "productId": "MM-PRD-017",
    "name": "Real Fruit Power Mixed Fruit Juice",
    "brand": "Real",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Fruit Juices",
    "sellingPrice": 9500,
    "mrp": 10000,
    "unit": "pack",
    "packageSize": "10 x 135 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Refreshing multi-pack of 9 blended fruit juices with no added preservatives.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5ca3e392-7bae-4e6c-bf16-923de62b1ecd.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-018",
    "productId": "MM-PRD-018",
    "name": "Tata Tea Gold",
    "brand": "Tata Tea",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Tea",
    "sellingPrice": 18500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Rich Assam CTC grains blended with 15% gently rolled aromatic long leaves.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/c497a887-aadb-4fd4-a7d3-e3b5241adeb4.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-019",
    "productId": "MM-PRD-019",
    "name": "Amul Taaza Toned Milk",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Milk",
    "sellingPrice": 3100,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "500 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh",
      "Bestseller"
    ],
    "description": "Fresh pasteurised toned milk with 3% milk fat for everyday tea, coffee, and cereals.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5734b087-3ad9-485f-bbe2-52079cd9e35d.png",
    "availableStock": 60,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-020",
    "productId": "MM-PRD-020",
    "name": "Harvest Gold Atta Whole Wheat Bread",
    "brand": "Harvest Gold",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Bread & Pav",
    "sellingPrice": 7000,
    "mrp": 0,
    "unit": "loaf",
    "packageSize": "450 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh"
    ],
    "description": "Soft, wholesome 100% whole-wheat sliced bread baked fresh daily.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1786977877773-261.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-021",
    "productId": "MM-PRD-021",
    "name": "Nutella Hazelnut Chocolate Spread with Cocoa",
    "brand": "Nutella",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Jam & Spreads",
    "sellingPrice": 30600,
    "mrp": 42900,
    "unit": "jar",
    "packageSize": "350 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "Bestseller"
    ],
    "description": "Velvety roasted hazelnut and rich cocoa spread for toast, pancakes, and late-night spoons.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771780767527-1654.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-022",
    "productId": "MM-PRD-022",
    "name": "Nescafe Classic Instant Coffee",
    "brand": "Nescafe",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Coffee",
    "sellingPrice": 12400,
    "mrp": 0,
    "unit": "jar",
    "packageSize": "24 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "100% pure roasted coffee beans delivering bold, unmistakable aroma in every cup.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/e2217132-ddf7-40ca-a32e-13a2b2a11851.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-023",
    "productId": "MM-PRD-023",
    "name": "Kellogg's Original Corn Flakes",
    "brand": "Kellogg's",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Cereals",
    "sellingPrice": 9900,
    "mrp": 0,
    "unit": "box",
    "packageSize": "275 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh"
    ],
    "description": "Crispy sun-ripened golden corn flakes fortified with iron and B vitamins.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/99a0ed98-a288-4d13-b910-c737617a9251.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-024",
    "productId": "MM-PRD-024",
    "name": "Tresemme Keratin Smooth Shampoo",
    "brand": "TRESemme",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Shampoo",
    "sellingPrice": 18900,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "180 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Salon-smooth shampoo infused with keratin and argan oil for up to 72-hour frizz control.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785314876361-97.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-025",
    "productId": "MM-PRD-025",
    "name": "Dettol Original Foaming Hand Wash",
    "brand": "Dettol",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Handwash",
    "sellingPrice": 10300,
    "mrp": 10900,
    "unit": "bottle",
    "packageSize": "250 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Rich micro-foam handwash offering trusted 99.9% germ protection with pine freshness.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/fd5af320d7c34f6db752c008ff8576a5.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-026",
    "productId": "MM-PRD-026",
    "name": "Dettol Original Instant Hand Sanitizer",
    "brand": "Dettol",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Masks & Sanitizers",
    "sellingPrice": 3300,
    "mrp": 3500,
    "unit": "bottle",
    "packageSize": "50 ml",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Rinse-free pocket hand sanitizer that kills 99.9% of germs on the go.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5e861d97-44d7-4cd5-a579-17d5b8933e63.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-027",
    "productId": "MM-PRD-027",
    "name": "Flair Ezee Click 0.7mm Ball Pen (Blue)",
    "brand": "Flair",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Pens & Pencils",
    "sellingPrice": 3500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "5 pcs",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Smooth retractable 0.7mm blue ink ballpoint pens for effortless note-taking.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771221584742-1198.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-028",
    "productId": "MM-PRD-028",
    "name": "Classmate Single Line Notebook",
    "brand": "Classmate",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Notebooks & Diaries",
    "sellingPrice": 4800,
    "mrp": 0,
    "unit": "book",
    "packageSize": "1 pc",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Eco-friendly chlorine-free white paper single-line notebook.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/c0336041-9e41-4711-8ac8-255b6eb0690a.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-029",
    "productId": "MM-PRD-029",
    "name": "Amul Salted Butter",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Cheese & Butter",
    "sellingPrice": 6600,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Utterly butterly delicious pasteurised salted table butter.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781155438653-138.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-030",
    "productId": "MM-PRD-030",
    "name": "Nutrich Farm Fresh Protein Rich Eggs",
    "brand": "Nutrich",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Eggs",
    "sellingPrice": 6100,
    "mrp": 7500,
    "unit": "pack",
    "packageSize": "6 pcs",
    "deliveryEta": "10 mins",
    "isVeg": false,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "High Protein"
    ],
    "description": "Hygienically cleaned, farm-fresh protein-rich eggs in a safe carton.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/1d0a35ac3d2c4afc8637f6a68b1adee3.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-056",
    "productId": "MM-PRD-056",
    "name": "Amul Gold Full Cream Milk",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Milk",
    "sellingPrice": 3800,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "500 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller",
      "Fresh"
    ],
    "description": "Rich, creamy 6% fat pasteurised full cream milk ideal for thick chai, curd, and desserts.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/628c97e0-5ed4-425d-a667-1d3bfa6f0bde.png",
    "availableStock": 65,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-057",
    "productId": "MM-PRD-057",
    "name": "Mother Dairy Cow Milk",
    "brand": "Mother Dairy",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Milk",
    "sellingPrice": 3300,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "500 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Light, nutritious pasteurised cow milk fortified with Vitamin A & D.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1780632898141-4.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-058",
    "productId": "MM-PRD-058",
    "name": "Britannia Atta Bread (No Maida)",
    "brand": "Britannia",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Bread & Pav",
    "sellingPrice": 7000,
    "mrp": 0,
    "unit": "loaf",
    "packageSize": "450 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Zero-maida 100% whole wheat atta bread packed with dietary fibre.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/69f47c15-5ab1-4262-b9a8-624be9f550b7.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-059",
    "productId": "MM-PRD-059",
    "name": "Harvest Gold White Bread",
    "brand": "Harvest Gold",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Bread & Pav",
    "sellingPrice": 3500,
    "mrp": 0,
    "unit": "loaf",
    "packageSize": "350 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Pillow-soft classic sliced white sandwich bread.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9b3e11ab-9a5d-463d-b098-379a04ce5b7e.png",
    "availableStock": 42,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-060",
    "productId": "MM-PRD-060",
    "name": "Table White Eggs",
    "brand": "Table White",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Eggs",
    "sellingPrice": 10300,
    "mrp": 14000,
    "unit": "pack",
    "packageSize": "10 pcs",
    "deliveryEta": "10 mins",
    "isVeg": false,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "High Protein"
    ],
    "description": "Fresh, UV-sanitised white table eggs sourced daily from certified farms.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/4bf10560-0335-4667-b125-5c7b1c653c60.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-061",
    "productId": "MM-PRD-061",
    "name": "Eggoz Nutrition White Protein Rich Eggs",
    "brand": "Eggoz",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Eggs",
    "sellingPrice": 15000,
    "mrp": 18500,
    "unit": "pack",
    "packageSize": "10 pcs",
    "deliveryEta": "10 mins",
    "isVeg": false,
    "isFeatured": false,
    "tags": [
      "High Protein"
    ],
    "description": "Herbal-fed hens, bright orange yolks, and 11-safety-check farm fresh eggs.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/0140da85-0e11-4d15-9db1-923b06488dba.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-062",
    "productId": "MM-PRD-062",
    "name": "FruBon Hung Cup Curd",
    "brand": "FruBon",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Curd & Yogurt",
    "sellingPrice": 7400,
    "mrp": 8000,
    "unit": "cup",
    "packageSize": "400 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Extra-thick, velvety creamy hung curd ideal for dips, smoothies, and raitas.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/d8ff682693f944cbb0a40d78ade13bb5.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-063",
    "productId": "MM-PRD-063",
    "name": "Amul Masti Pouch Curd",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Curd & Yogurt",
    "sellingPrice": 3700,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "380 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Thick, smooth pasteurised dahi set from pure milk.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/3af56c86-9a93-4d0c-a8d5-cf38493e4120.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-064",
    "productId": "MM-PRD-064",
    "name": "Mother Dairy Classic Pouch Curd",
    "brand": "Mother Dairy",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Curd & Yogurt",
    "sellingPrice": 3700,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "390 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Classic homestyle probiotic dahi with rich, balanced tang.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1774944833006-527.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-065",
    "productId": "MM-PRD-065",
    "name": "D'lecta Processed Cheese Slices",
    "brand": "D'lecta",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Cheese & Butter",
    "sellingPrice": 9500,
    "mrp": 18900,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Individually wrapped creamy cheddar cheese slices that melt cleanly in sandwiches and burgers.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1784006908318-37.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-066",
    "productId": "MM-PRD-066",
    "name": "Amul Blend Diced Cheese",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Cheese & Butter",
    "sellingPrice": 12500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Mozzarella and cheddar diced blend crafted for stretchy homemade pizzas and pastas.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/dfa345bf-052e-4657-ae4f-859bfe45fecf.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-067",
    "productId": "MM-PRD-067",
    "name": "Gowardhan Classic Block Paneer",
    "brand": "Gowardhan",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Paneer & Tofu",
    "sellingPrice": 9500,
    "mrp": 11500,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "High Protein"
    ],
    "description": "Soft, rich cow-milk paneer block for curries, tikkas, and bhurji.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1782198535399-585.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-068",
    "productId": "MM-PRD-068",
    "name": "Mother Dairy Paneer",
    "brand": "Mother Dairy",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Paneer & Tofu",
    "sellingPrice": 10000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "High Protein",
      "Fresh"
    ],
    "description": "Vacuum-sealed fresh malai paneer with tender, melt-in-mouth texture.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1774944833006-466.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-069",
    "productId": "MM-PRD-069",
    "name": "Amul Fresh Malai Paneer",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-dairy-bread-eggs",
      "name": "Dairy, Bread & Eggs",
      "slug": "dairy-bread-eggs"
    },
    "subcategory": "Paneer & Tofu",
    "sellingPrice": 9500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller",
      "High Protein"
    ],
    "description": "Fresh, hygienically packed creamy malai paneer cubes & block.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/7a1700ee-dd38-49cf-b34e-171ff84ac0e7.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-031",
    "productId": "MM-PRD-031",
    "name": "Fresh Banana",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Fruits",
    "sellingPrice": 4500,
    "mrp": 5800,
    "unit": "bunch",
    "packageSize": "3 pcs",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh",
      "Great Deal"
    ],
    "description": "Naturally ripened sweet yellow bananas packed with potassium and energy.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781861811153-216.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-032",
    "productId": "MM-PRD-032",
    "name": "Avocado Hass - Tanzania",
    "brand": "Imported Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Fruits",
    "sellingPrice": 8900,
    "mrp": 11200,
    "unit": "piece",
    "packageSize": "150 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh",
      "Great Deal"
    ],
    "description": "Creamy, nutty-textured Hass avocado rich in heart-healthy good fats.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776510391440-10.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-033",
    "productId": "MM-PRD-033",
    "name": "Coriander Bunch (Dhaniya Patta)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Vegetables",
    "sellingPrice": 1400,
    "mrp": 1800,
    "unit": "bunch",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Crisp, fragrant freshly harvested green coriander leaves.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/cc8401ed-66f1-4d31-9e89-d5eace0a9665.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-070",
    "productId": "MM-PRD-070",
    "name": "Onion (Pyaz)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Vegetables",
    "sellingPrice": 6300,
    "mrp": 8000,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh",
      "Great Deal"
    ],
    "description": "Hand-sorted firm red onions with pungent, sweet kitchen flavour.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/f53c1ea1-cfa0-438b-a14c-b4f5ebeed7dd.png",
    "availableStock": 55,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-071",
    "productId": "MM-PRD-071",
    "name": "Green Chilli (Hari Mirch)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Vegetables",
    "sellingPrice": 1300,
    "mrp": 1500,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Crisp, spicy farm-fresh green chillies for everyday tadkas and chutneys.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9b4cd95e-3f9e-4305-92a0-16d9875c6b4d.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-072",
    "productId": "MM-PRD-072",
    "name": "Cauliflower (Phool Gobhi)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Vegetables",
    "sellingPrice": 1700,
    "mrp": 1900,
    "unit": "piece",
    "packageSize": "400 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Compact, bright ivory cauliflower head crisp and ready for sabzi or paranthas.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781245059163-746.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-073",
    "productId": "MM-PRD-073",
    "name": "Ginger (Adrak)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Vegetables",
    "sellingPrice": 3400,
    "mrp": 4200,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Aromatic fresh ginger root essential for adrak chai and home cooking.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/e7c9461c-4a81-46cc-8215-5f9155026a6e.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-074",
    "productId": "MM-PRD-074",
    "name": "Baby Banana Pack of 2",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Fruits",
    "sellingPrice": 6900,
    "mrp": 8500,
    "unit": "pack",
    "packageSize": "2 x 4 pcs",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh"
    ],
    "description": "Extra-sweet bite-sized baby bananas perfect for quick hostel snacking.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1777953701494-6776.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-075",
    "productId": "MM-PRD-075",
    "name": "Tender Coconut (Nariyal)",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Fruits",
    "sellingPrice": 7500,
    "mrp": 9100,
    "unit": "piece",
    "packageSize": "1 pc",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Fresh",
      "Hydrating"
    ],
    "description": "Naturally sweet, electrolyte-rich tender green coconut water.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1778729709715-2.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-076",
    "productId": "MM-PRD-076",
    "name": "Yellaki Banana",
    "brand": "Farm Fresh",
    "categoryId": {
      "_id": "mm-cat-fruits-vegetables",
      "name": "Fruits & Vegetables",
      "slug": "fruits-vegetables"
    },
    "subcategory": "Fresh Fruits",
    "sellingPrice": 5800,
    "mrp": 7400,
    "unit": "bunch",
    "packageSize": "6 pcs",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Fresh",
      "Great Deal"
    ],
    "description": "Honey-sweet thin-skinned Yellaki bananas rich in natural fibre.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/3c5d2ba9-23f1-4408-8cc0-30bf0fca2269.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-077",
    "productId": "MM-PRD-077",
    "name": "Uncle Chipps Spicy Treat Potato Chips",
    "brand": "Uncle Chipps",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Chips & Wafers",
    "sellingPrice": 2000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "53 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Nostalgic crunchy ridged potato wafers dusted with tangy green masala.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/b4f627b4-dced-4cd6-b901-a65946d31fa0.png",
    "availableStock": 55,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-078",
    "productId": "MM-PRD-078",
    "name": "Beyond Snack Zero Banana Chips - Salt & Black Pepper",
    "brand": "Beyond Snack",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Chips & Wafers",
    "sellingPrice": 4400,
    "mrp": 5000,
    "unit": "pack",
    "packageSize": "50 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Authentic Kerala Nendran banana chips crisped with sea salt and cracked pepper.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1782323095081-138.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-079",
    "productId": "MM-PRD-079",
    "name": "Nutrirootz Sea Salt Roasted Edamame Beans",
    "brand": "Nutrirootz",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Chips & Wafers",
    "sellingPrice": 39900,
    "mrp": 99900,
    "unit": "pack",
    "packageSize": "400 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "High Protein"
    ],
    "description": "Crunchy high-protein dry-roasted edamame beans lightly tossed in sea salt.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/f0ff3ffd-0fbc-45e4-96bb-5474d26be9ab.png",
    "availableStock": 22,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-080",
    "productId": "MM-PRD-080",
    "name": "Haldiram's Bhujia",
    "brand": "Haldiram's",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Bhujia & Mixtures",
    "sellingPrice": 6000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Bestseller"
    ],
    "description": "Signature Bikaneri moth-bean bhujia with crisp golden crunch.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/dec1b8f0-67c4-42b7-802f-b7ef9c91911d.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-081",
    "productId": "MM-PRD-081",
    "name": "Haldiram's Lite Mixture Namkeen",
    "brand": "Haldiram's",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Bhujia & Mixtures",
    "sellingPrice": 4500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "150 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Airy rice flakes, peanuts, and mild spices for light chai-time munching.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/6c5a8237-fec8-464d-a6ad-a7abe0ea6c12.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-082",
    "productId": "MM-PRD-082",
    "name": "Haldiram's Bhujia Family Pack",
    "brand": "Haldiram's",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Bhujia & Mixtures",
    "sellingPrice": 12000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "400 g",
    "deliveryEta": "9 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Generous 400 g value pack of classic spiced Bikaneri bhujia.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9365d89c-5912-42a2-ae95-e250e45a4123.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-083",
    "productId": "MM-PRD-083",
    "name": "Snacks & Bites Baked Bhujia (Indian Masala)",
    "brand": "Snacks & Bites",
    "categoryId": {
      "_id": "mm-cat-snacks-munchies",
      "name": "Snacks & Munchies",
      "slug": "snacks-munchies"
    },
    "subcategory": "Bhujia & Mixtures",
    "sellingPrice": 24400,
    "mrp": 29900,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Guilt-free oven-baked masala bhujia with 60% less oil.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/e49e38b3984a4bd39fd0b256a42e02f2.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-084",
    "productId": "MM-PRD-084",
    "name": "Coca-Cola Soft Drink",
    "brand": "Coca-Cola",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Soft Drinks",
    "sellingPrice": 3800,
    "mrp": 4000,
    "unit": "bottle",
    "packageSize": "750 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled",
      "Bestseller"
    ],
    "description": "Classic ice-cold sparkling cola bottle made for sharing.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/0cd486df-ef71-4374-a3e1-159759a72787.png",
    "availableStock": 60,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-085",
    "productId": "MM-PRD-085",
    "name": "Thums Up Soft Drink",
    "brand": "Thums Up",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Soft Drinks",
    "sellingPrice": 3800,
    "mrp": 4000,
    "unit": "bottle",
    "packageSize": "750 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled",
      "Bestseller"
    ],
    "description": "Strong, fizzy thunderous cola refreshment served chilled.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1770356946958-58.png",
    "availableStock": 55,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-086",
    "productId": "MM-PRD-086",
    "name": "B Natural Coconut Cola Soft Drink",
    "brand": "B Natural",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Soft Drinks",
    "sellingPrice": 5700,
    "mrp": 6000,
    "unit": "can",
    "packageSize": "250 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Sparkling tender coconut water fused with crisp cola notes.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1779853608745-667.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-087",
    "productId": "MM-PRD-087",
    "name": "Vitantra Naturals Lychee & Basil Juice",
    "brand": "Vitantra",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Soft Drinks",
    "sellingPrice": 6000,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "300 ml",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Juicy lychee nectar infused with cooling sabja basil seeds.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/8789a40b29c64c11b769cc163091219e.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-088",
    "productId": "MM-PRD-088",
    "name": "Maaza Mango Drink",
    "brand": "Maaza",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Fruit Juices",
    "sellingPrice": 3900,
    "mrp": 4000,
    "unit": "bottle",
    "packageSize": "600 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled",
      "Bestseller"
    ],
    "description": "Thick, luscious Alphonso mango drink chilled to perfection.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785470076523-472.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-089",
    "productId": "MM-PRD-089",
    "name": "Maaza Mango Drink Mini Pack",
    "brand": "Maaza",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Fruit Juices",
    "sellingPrice": 9200,
    "mrp": 10000,
    "unit": "pack",
    "packageSize": "10 x 125 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Handy 10-pack of chilled real mango tetra drinks.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/429f55ff-ea0c-4ed6-90fd-75c888f98ef8.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-090",
    "productId": "MM-PRD-090",
    "name": "7UP Nimbooz Lemon Lime Drink",
    "brand": "7UP Nimbooz",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Fruit Juices",
    "sellingPrice": 2500,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "350 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Asli nimbu pani taste made with real lemon juice for instant cooling.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/2e5f96c5-fa3d-4d72-a739-482275ea7662.png",
    "availableStock": 48,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-091",
    "productId": "MM-PRD-091",
    "name": "Minute Maid Pulpy Orange Fruit Drink",
    "brand": "Minute Maid",
    "categoryId": {
      "_id": "mm-cat-cold-drinks-juices",
      "name": "Cold Drinks & Juices",
      "slug": "cold-drinks-juices"
    },
    "subcategory": "Fruit Juices",
    "sellingPrice": 7800,
    "mrp": 9000,
    "unit": "bottle",
    "packageSize": "1 ltr",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Zesty orange drink bursting with real juicy orange pulp cells.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1770356946958-256.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-038",
    "productId": "MM-PRD-038",
    "name": "Sunfeast Farmlite Sugar Free Hazelnut & Oat Cookies",
    "brand": "Sunfeast",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 7500,
    "mrp": 10000,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Zero Sugar"
    ],
    "description": "No-added-sugar crunchy roasted hazelnut and wholegrain oat cookies.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1787140713369-189.png",
    "availableStock": 38,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-092",
    "productId": "MM-PRD-092",
    "name": "Sunfeast Farmlite Sugar Free ChocoNut Cookies",
    "brand": "Sunfeast",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 7500,
    "mrp": 10000,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Zero Sugar"
    ],
    "description": "Wholesome dark cocoa and roasted nut cookies with zero added sugar.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1787140713369-453.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-093",
    "productId": "MM-PRD-093",
    "name": "Parle Hide & Seek Choco Chip Cookies",
    "brand": "Parle",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 2900,
    "mrp": 3000,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Bestseller"
    ],
    "description": "India’s iconic chocolate moulded cookies studded with rich choco chips.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785180077784-3.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-094",
    "productId": "MM-PRD-094",
    "name": "Parle Hide & Seek Chocolate Chip Cookies Value Pack",
    "brand": "Parle",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cookies",
    "sellingPrice": 4200,
    "mrp": 6000,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "Bestseller"
    ],
    "description": "Double-size pack of crisp chocolate chip cookies for coffee breaks.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776829632782-4.png",
    "availableStock": 48,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-095",
    "productId": "MM-PRD-095",
    "name": "Sunfeast Dark Fantasy Choco Sandwich Crème Biscuits",
    "brand": "Sunfeast",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cream Biscuits",
    "sellingPrice": 1500,
    "mrp": 3000,
    "unit": "pack",
    "packageSize": "79 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Dark chocolate biscuit shells sandwiching smooth velvet chocolate crème.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785296870947-438.png",
    "availableStock": 60,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-096",
    "productId": "MM-PRD-096",
    "name": "Britannia Treat Jim Jam Sandwich Crème Biscuits",
    "brand": "Britannia",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cream Biscuits",
    "sellingPrice": 3500,
    "mrp": 4000,
    "unit": "pack",
    "packageSize": "138 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Crunchy vanilla crème biscuits topped with a sweet sugar-dusted fruit jam heart.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1780033780141-91.png",
    "availableStock": 45,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-097",
    "productId": "MM-PRD-097",
    "name": "Sunfeast Dark Fantasy Bourbon Biscuit",
    "brand": "Sunfeast",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cream Biscuits",
    "sellingPrice": 1500,
    "mrp": 3000,
    "unit": "pack",
    "packageSize": "99 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Sugar-crystal dusted chocolate bourbon biscuits with rich cocoa crème.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785296870947-426.png",
    "availableStock": 55,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-098",
    "productId": "MM-PRD-098",
    "name": "Malkist Cheese Flavoured Cracker Biscuit",
    "brand": "Malkist",
    "categoryId": {
      "_id": "mm-cat-bakery-biscuits",
      "name": "Bakery & Biscuits",
      "slug": "bakery-biscuits"
    },
    "subcategory": "Cream Biscuits",
    "sellingPrice": 5700,
    "mrp": 6000,
    "unit": "pack",
    "packageSize": "150 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Flaky oven-baked crispy crackers layered with savoury cheddar cheese cream.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1776059695367-23.png",
    "availableStock": 38,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-034",
    "productId": "MM-PRD-034",
    "name": "Kellogg's Multigrain Chocos Moons & Stars",
    "brand": "Kellogg's",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Cereals",
    "sellingPrice": 38500,
    "mrp": 69900,
    "unit": "pack",
    "packageSize": "1.15 kg",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "Value Pack"
    ],
    "description": "Crunchy chocolatey multigrain moons and stars breakfast cereal mega pack.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/3d3abf9f-c12d-4a38-9174-252cf2d03d34.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-099",
    "productId": "MM-PRD-099",
    "name": "Maggi Masala 2-Minute Instant Noodles",
    "brand": "Maggi",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Noodles",
    "sellingPrice": 6000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "280 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Classic 4-pack of India’s favourite 2-minute masala noodles.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1778664014838-481.png",
    "availableStock": 65,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-100",
    "productId": "MM-PRD-100",
    "name": "Maggi 2-Minute Instant Noodles Family Pack",
    "brand": "Maggi",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Noodles",
    "sellingPrice": 16200,
    "mrp": 18000,
    "unit": "pack",
    "packageSize": "840 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Stock-up 12-pack of classic Maggi Masala instant noodles.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781696808777-14.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-101",
    "productId": "MM-PRD-101",
    "name": "Maggi Nutrilicious Veg Atta Noodles",
    "brand": "Maggi",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Noodles",
    "sellingPrice": 10900,
    "mrp": 11600,
    "unit": "pack",
    "packageSize": "290 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Whole wheat atta noodles paired with colourful vegetables and roasted spices.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1778063967419-36.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-102",
    "productId": "MM-PRD-102",
    "name": "McCain French Fries",
    "brand": "McCain",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Frozen Veg Snacks",
    "sellingPrice": 9900,
    "mrp": 12900,
    "unit": "pack",
    "packageSize": "420 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "Bestseller"
    ],
    "description": "Golden, restaurant-style crisp potato French fries ready in 3 minutes.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1784521384045-481.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-103",
    "productId": "MM-PRD-103",
    "name": "McCain Chilli Garlic Potato Bite Nuggets",
    "brand": "McCain",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Frozen Veg Snacks",
    "sellingPrice": 12900,
    "mrp": 16300,
    "unit": "pack",
    "packageSize": "420 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Crunchy golden potato pops seasoned with roasted garlic and red chilli flakes.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1784521384045-473.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-104",
    "productId": "MM-PRD-104",
    "name": "McCain Cheese Pizza Style Mini Samosa",
    "brand": "McCain",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Frozen Veg Snacks",
    "sellingPrice": 11800,
    "mrp": 15700,
    "unit": "pack",
    "packageSize": "240 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Crispy bite-sized samosas stuffed with gooey mozzarella and pizza herbs.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1784521384045-507.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-105",
    "productId": "MM-PRD-105",
    "name": "Protein Pantry No Maida Soya Chaap",
    "brand": "Protein Pantry",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Frozen Veg Snacks",
    "sellingPrice": 9900,
    "mrp": 12000,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "High Protein"
    ],
    "description": "Zero-maida high-protein tender soya chaap sticks ready to grill or curry.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/69b1ca0751c7457c9e21159a33c001c3.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-106",
    "productId": "MM-PRD-106",
    "name": "Handi Samak Vada Frozen Snack",
    "brand": "Handi",
    "categoryId": {
      "_id": "mm-cat-breakfast-instant-food",
      "name": "Breakfast & Instant Food",
      "slug": "breakfast-instant-food"
    },
    "subcategory": "Frozen Veg Snacks",
    "sellingPrice": 20000,
    "mrp": 24900,
    "unit": "pack",
    "packageSize": "240 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Crispy fasting-friendly samak and peanut vadas ready to air-fry or pan-crisp.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/8d3f970e-5921-497c-ad43-fada87488856.png",
    "availableStock": 22,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-035",
    "productId": "MM-PRD-035",
    "name": "Cadbury Dairy Milk Silk Oreo Chocolate Bar",
    "brand": "Cadbury",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Chocolates",
    "sellingPrice": 20500,
    "mrp": 21500,
    "unit": "bar",
    "packageSize": "124 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Velvety Cadbury Silk milk chocolate filled with crunchy Oreo cookie bits & crème.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/rc-upload-1771857245207-493.png",
    "availableStock": 48,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-036",
    "productId": "MM-PRD-036",
    "name": "Amul Vanilla Magic Ice Cream Tub",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Ice Cream Tubs",
    "sellingPrice": 19500,
    "mrp": 0,
    "unit": "tub",
    "packageSize": "1 ltr",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled",
      "Bestseller"
    ],
    "description": "Real milk creamy classic vanilla ice cream family tub.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/dd61e14d-e3f6-47fd-9448-23c4c33c20e5.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-037",
    "productId": "MM-PRD-037",
    "name": "Nestle KitKat 4 Fingers Choco Coated Wafer Bar",
    "brand": "Nestle",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Chocolates",
    "sellingPrice": 3000,
    "mrp": 0,
    "unit": "bar",
    "packageSize": "38.5 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Crisp oven-baked wafer fingers enrobed in smooth milk chocolate.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/dce27cb9-f7c0-49b8-9721-7c8eaa142a86.png",
    "availableStock": 60,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-107",
    "productId": "MM-PRD-107",
    "name": "Cadbury Dairy Milk Shots Chocolatey Balls",
    "brand": "Cadbury",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Chocolates",
    "sellingPrice": 10500,
    "mrp": 11600,
    "unit": "pack",
    "packageSize": "185.6 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Crunchy sugar-shelled Dairy Milk chocolate bites in a shareable pouch.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771598525494-2253.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-108",
    "productId": "MM-PRD-108",
    "name": "Cadbury Dairy Milk Chocolate Bar",
    "brand": "Cadbury",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Chocolates",
    "sellingPrice": 2500,
    "mrp": 0,
    "unit": "bar",
    "packageSize": "25 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Bestseller"
    ],
    "description": "Classic creamy milk chocolate bar made with a glass and a half of milk.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5fccba1a-1f4b-4d1f-ada7-153835ebd773.png",
    "availableStock": 65,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-109",
    "productId": "MM-PRD-109",
    "name": "Amul Dark Chocolate Bar",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Chocolates",
    "sellingPrice": 4500,
    "mrp": 0,
    "unit": "bar",
    "packageSize": "35 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Smooth 55% rich dark chocolate crafted from pure cocoa butter.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771595609969-1774.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-110",
    "productId": "MM-PRD-110",
    "name": "Havmor Sitafal Ice Cream Tub",
    "brand": "Havmor",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Ice Cream Tubs",
    "sellingPrice": 23000,
    "mrp": 0,
    "unit": "tub",
    "packageSize": "500 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Chilled"
    ],
    "description": "Indulgent real custard apple pulp blended into rich dairy ice cream.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1770096717878-144.png",
    "availableStock": 22,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-111",
    "productId": "MM-PRD-111",
    "name": "Amul Chocolate Brownie Ice Cream Tub",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Ice Cream Tubs",
    "sellingPrice": 23000,
    "mrp": 0,
    "unit": "tub",
    "packageSize": "1 ltr",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Decadent cocoa ice cream swirled with fudgy chocolate brownie chunks.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1782191834621-18.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-112",
    "productId": "MM-PRD-112",
    "name": "Amul Chocochips Ice Cream Tub",
    "brand": "Amul",
    "categoryId": {
      "_id": "mm-cat-sweet-tooth",
      "name": "Sweet Tooth",
      "slug": "sweet-tooth"
    },
    "subcategory": "Ice Cream Tubs",
    "sellingPrice": 23000,
    "mrp": 0,
    "unit": "tub",
    "packageSize": "1 ltr",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Chilled"
    ],
    "description": "Velvety chocolate dairy ice cream studded with crisp dark chocolate chips.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1782113659502-438.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-039",
    "productId": "MM-PRD-039",
    "name": "Tata Tea Premium Mini Pack",
    "brand": "Tata Tea",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Tea",
    "sellingPrice": 4500,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Desh Ki Chai — bold Assam blend crafted for North Indian palates.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/31bf6470-2a02-45c1-a340-4793cfbd9186.png",
    "availableStock": 42,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-040",
    "productId": "MM-PRD-040",
    "name": "Blue Tokai Attikan Estate Home Espresso Ground Coffee",
    "brand": "Blue Tokai",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Coffee",
    "sellingPrice": 43200,
    "mrp": 45000,
    "unit": "pack",
    "packageSize": "150 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Specialty"
    ],
    "description": "100% Arabica medium-dark roast with tasting notes of dark chocolate, figs, and roasted almonds.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1775816565267-167.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-113",
    "productId": "MM-PRD-113",
    "name": "Brooke Bond Taaza Tea",
    "brand": "Brooke Bond",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Tea",
    "sellingPrice": 6000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Fresh green tea-leaf infused CTC granules for a bright, rejuvenating cup.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781468396266-34.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-114",
    "productId": "MM-PRD-114",
    "name": "Glory's Radha Tea",
    "brand": "Glory's",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Tea",
    "sellingPrice": 43000,
    "mrp": 48000,
    "unit": "pack",
    "packageSize": "4 x 250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Rich strong Assam leaf blend in a 1 kg multipack.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/d8261d5242e84beea26aeff2a5703767.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-115",
    "productId": "MM-PRD-115",
    "name": "SUNAKSHI Platinum Tea",
    "brand": "SUNAKSHI",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Tea",
    "sellingPrice": 35000,
    "mrp": 40000,
    "unit": "pack",
    "packageSize": "2 x 250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Premium aromatic golden liquor CTC tea twin pack.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/ef1c784ccfc5467d93bbbcfe969dfb08.png",
    "availableStock": 22,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-116",
    "productId": "MM-PRD-116",
    "name": "Nescafe Classic Instant Coffee Sachets",
    "brand": "Nescafe",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Coffee",
    "sellingPrice": 13500,
    "mrp": 15000,
    "unit": "pack",
    "packageSize": "30 x 2.2 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "30 single-serve Nescafe sachets — mess-free study fuel for hostel desks.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/c0163c10-3de7-4f27-9108-ace019b89222.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-117",
    "productId": "MM-PRD-117",
    "name": "Nescafe Classic Instant Coffee Strip Pack",
    "brand": "Nescafe",
    "categoryId": {
      "_id": "mm-cat-tea-coffee-milk-drinks",
      "name": "Tea, Coffee & Milk Drinks",
      "slug": "tea-coffee-milk-drinks"
    },
    "subcategory": "Coffee",
    "sellingPrice": 14400,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "72 x 1 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "72 mini instant coffee sachets for dorms, exam marathons, and quick iced coffee.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/12758948-ee9c-4e40-81f4-5169e70be482.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-041",
    "productId": "MM-PRD-041",
    "name": "Aashirvaad Shudh Chakki Atta (0% Maida)",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Atta",
    "sellingPrice": 24400,
    "mrp": 26700,
    "unit": "pack",
    "packageSize": "5 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "100% pure chakki-ground whole wheat flour for soft, fluffy rotis.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/5cbf25bd-cc94-4480-9b2f-280c3c76b400.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-042",
    "productId": "MM-PRD-042",
    "name": "Daawat Rozana Super Basmati Rice",
    "brand": "Daawat",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Rice",
    "sellingPrice": 10000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Finest aged medium-grain aromatic basmati rice for everyday meals and pulao.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/d526078e-da2f-4255-99c8-5eb99a4df0f9.png",
    "availableStock": 35,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-043",
    "productId": "MM-PRD-043",
    "name": "Tata Sampann Unpolished Toor Dal",
    "brand": "Tata Sampann",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Dal",
    "sellingPrice": 20000,
    "mrp": 25400,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "High Protein"
    ],
    "description": "Unpolished farm-sourced arhar dal retaining natural protein and authentic taste.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=1080/da/cms-assets/cms/product/9ed96dcb-c4bb-4040-a1f6-bab78ac0c4fb.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-118",
    "productId": "MM-PRD-118",
    "name": "Aashirvaad 0% Maida MP Chakki Atta",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Atta",
    "sellingPrice": 26300,
    "mrp": 30900,
    "unit": "pack",
    "packageSize": "5 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Choice Madhya Pradesh wheat stone-milled for sweet, soft chapatis.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1780996492697-110.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-119",
    "productId": "MM-PRD-119",
    "name": "Aashirvaad Shudh Chakki Atta Family Pack",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Atta",
    "sellingPrice": 45700,
    "mrp": 49900,
    "unit": "pack",
    "packageSize": "10 kg",
    "deliveryEta": "13 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "10 kg household value pack of 100% pure whole wheat chakki atta.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/178ee5ad-1ac5-4218-abc2-6d6e9adf2d5f.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-120",
    "productId": "MM-PRD-120",
    "name": "Aashirvaad Select 100% MP Sharbati Atta",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Atta",
    "sellingPrice": 14100,
    "mrp": 15600,
    "unit": "pack",
    "packageSize": "2 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Premium Sehore MP Sharbati wheat grains milled for rotis that stay soft for hours.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1780996492697-155.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-121",
    "productId": "MM-PRD-121",
    "name": "Fortune Fresh Chakki Atta",
    "brand": "Fortune",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Atta",
    "sellingPrice": 42700,
    "mrp": 48500,
    "unit": "pack",
    "packageSize": "10 kg",
    "deliveryEta": "13 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "100% atta, 0% maida traditional chakki-ground wheat flour.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1769779424274-252.png",
    "availableStock": 18,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-122",
    "productId": "MM-PRD-122",
    "name": "Zeeba Everyday Basmati Rice",
    "brand": "Zeeba",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Rice",
    "sellingPrice": 38900,
    "mrp": 57000,
    "unit": "pack",
    "packageSize": "5 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Fluffy, non-sticky Himalayan foothill everyday basmati rice.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/932c2966-c6c2-4a1b-90be-53691d658c9a.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-123",
    "productId": "MM-PRD-123",
    "name": "Fortune Rozana Gold Basmati Rice",
    "brand": "Fortune",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Rice",
    "sellingPrice": 10700,
    "mrp": 13000,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Long-grain fragrant basmati rice ideal for jeera rice and khichdi.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/a36272bb-1bfd-49c7-94e2-cc784b9a11c2.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-124",
    "productId": "MM-PRD-124",
    "name": "Whole Farm Premium Parmal Rice",
    "brand": "Whole Farm",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Rice",
    "sellingPrice": 6500,
    "mrp": 12000,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Clean, naturally sorted everyday parmal rice for steamed rice and dal chawal.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/4a74408a-b177-44e0-9b57-e774b26fef95.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-125",
    "productId": "MM-PRD-125",
    "name": "Fortune Rozana Super Basmati Rice Value Pack",
    "brand": "Fortune",
    "categoryId": {
      "_id": "mm-cat-atta-rice-dal",
      "name": "Atta, Rice & Dal",
      "slug": "atta-rice-dal"
    },
    "subcategory": "Rice",
    "sellingPrice": 42000,
    "mrp": 49500,
    "unit": "pack",
    "packageSize": "5 kg",
    "deliveryEta": "13 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "5 kg value sack of aged medium-grain aromatic basmati rice.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/078f0907-9715-4990-8756-f46ffe652d87.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-044",
    "productId": "MM-PRD-044",
    "name": "Fortune Soya Health Refined Soyabean Oil",
    "brand": "Fortune",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Oil",
    "sellingPrice": 17100,
    "mrp": 19000,
    "unit": "pouch",
    "packageSize": "1 ltr",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Light, versatile refined soyabean cooking oil fortified with Vitamins A & D.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785844587333-178.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-045",
    "productId": "MM-PRD-045",
    "name": "Catch Turmeric Powder (Haldi)",
    "brand": "Catch",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Powdered Spices",
    "sellingPrice": 3700,
    "mrp": 4500,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Low-temperature ground vibrant yellow haldi preserving natural curcumin.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771991783673-922.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-126",
    "productId": "MM-PRD-126",
    "name": "Fortune Premium Kachi Ghani Pure Mustard Oil",
    "brand": "Fortune",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Oil",
    "sellingPrice": 26000,
    "mrp": 28000,
    "unit": "bottle",
    "packageSize": "910 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Cold-pressed traditional kachi ghani mustard oil with natural pungency.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1771824015094-4.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-127",
    "productId": "MM-PRD-127",
    "name": "Milkfood Rich Desi Ghee",
    "brand": "Milkfood",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Desi Ghee",
    "sellingPrice": 32200,
    "mrp": 36500,
    "unit": "pack",
    "packageSize": "450 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Rich granular aroma pure desi ghee for dal tadka, rotis, and sweets.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/a491598b-6fca-4706-ae79-da4993327fd9.png",
    "availableStock": 24,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-128",
    "productId": "MM-PRD-128",
    "name": "Aashirvaad Select Pure Cow Ghee",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Desi Ghee",
    "sellingPrice": 77800,
    "mrp": 84000,
    "unit": "jar",
    "packageSize": "910 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Slow-cooked golden granular pure cow ghee with rich traditional aroma.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/19a26600-2fe5-4fe4-ad80-23d36eda603f.png",
    "availableStock": 18,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-129",
    "productId": "MM-PRD-129",
    "name": "Tata Salt Vacuum Evaporated Iodised",
    "brand": "Tata Salt",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Salt & Sugar",
    "sellingPrice": 3100,
    "mrp": 3400,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Desh Ka Namak — free-flowing vacuum-evaporated pure iodised salt.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/691b74b3-ba1c-4ffe-ac6a-48a52c67eec6.png",
    "availableStock": 50,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-130",
    "productId": "MM-PRD-130",
    "name": "Aashirvaad Himalayan Pink Salt (Sendha Namak)",
    "brand": "Aashirvaad",
    "categoryId": {
      "_id": "mm-cat-masala-oil-more",
      "name": "Masala, Oil & More",
      "slug": "masala-oil-more"
    },
    "subcategory": "Salt & Sugar",
    "sellingPrice": 7900,
    "mrp": 12000,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Unrefined mineral-rich natural Himalayan pink rock salt.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/b1227814-0de5-4efb-a4b7-9a79aba16cca.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-046",
    "productId": "MM-PRD-046",
    "name": "Kissan Fresh Tomato Ketchup",
    "brand": "Kissan",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Tomato Ketchup",
    "sellingPrice": 9900,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "825 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Bestseller"
    ],
    "description": "Made with 100% real juicy sun-ripened tomatoes in an easy-pour spout pouch.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/f07e5c72-95e3-49a3-8697-e9b53d21b583.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-047",
    "productId": "MM-PRD-047",
    "name": "Yu Zero Sugar Tomato Ketchup",
    "brand": "Yu",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Tomato Ketchup",
    "sellingPrice": 9900,
    "mrp": 18000,
    "unit": "bottle",
    "packageSize": "270 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Zero Sugar"
    ],
    "description": "Tangy real-tomato ketchup crafted with zero refined sugar or preservatives.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1785388083699-50.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-131",
    "productId": "MM-PRD-131",
    "name": "Maggi Hot & Sweet Tomato Chilli Sauce",
    "brand": "Maggi",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Tomato Ketchup",
    "sellingPrice": 8000,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "200 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Bestseller"
    ],
    "description": "Iconic tangy tomato and red chilli dip that pairs with every samosa, fry, and sandwich.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/e5b2c171-702c-42f4-a4da-bd78d8b6a6f0.png",
    "availableStock": 38,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-132",
    "productId": "MM-PRD-132",
    "name": "Kissan Mixed Fruit Jam",
    "brand": "Kissan",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Jam & Spreads",
    "sellingPrice": 9000,
    "mrp": 0,
    "unit": "jar",
    "packageSize": "200 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Fruity, easy-spread blend of 8 real fruits for breakfast toast and rolls.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1778656176725-23.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-133",
    "productId": "MM-PRD-133",
    "name": "Wingreens Farms Cold Pressed Oil Mayonnaise",
    "brand": "Wingreens Farms",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Mayonnaise",
    "sellingPrice": 11700,
    "mrp": 14900,
    "unit": "pouch",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Rich, creamy 100% vegetarian mayo crafted with cold-pressed oil.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/a4152d94e5d24f77a000ee6484229895.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-134",
    "productId": "MM-PRD-134",
    "name": "Dr. Oetker FunFoods Veg Mayonnaise Original",
    "brand": "Dr. Oetker",
    "categoryId": {
      "_id": "mm-cat-sauces-spreads",
      "name": "Sauces & Spreads",
      "slug": "sauces-spreads"
    },
    "subcategory": "Mayonnaise",
    "sellingPrice": 4900,
    "mrp": 0,
    "unit": "pouch",
    "packageSize": "100 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Silky eggless sandwich and burger mayo in a convenient spout pouch.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/12852376-d385-4d91-aff8-e6629bc7a49e.png",
    "availableStock": 40,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-048",
    "productId": "MM-PRD-048",
    "name": "Whole Farm Grocery Raw Makhana",
    "brand": "Whole Farm",
    "categoryId": {
      "_id": "mm-cat-organic-healthy-living",
      "name": "Organic & Healthy Living",
      "slug": "organic-healthy-living"
    },
    "subcategory": "Dry Fruits",
    "sellingPrice": 12800,
    "mrp": 21000,
    "unit": "pack",
    "packageSize": "100 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal",
      "Healthy"
    ],
    "description": "Large, crunchy hand-picked fox nuts ideal for dry roasting or kheer.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/19217ea1-db1d-48a3-bb0d-733615c083d2.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-049",
    "productId": "MM-PRD-049",
    "name": "Farmley Roasted Himalayan Salted Makhana",
    "brand": "Farmley",
    "categoryId": {
      "_id": "mm-cat-organic-healthy-living",
      "name": "Organic & Healthy Living",
      "slug": "organic-healthy-living"
    },
    "subcategory": "Dry Fruits Snacks",
    "sellingPrice": 20000,
    "mrp": 23900,
    "unit": "pack",
    "packageSize": "77 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Healthy"
    ],
    "description": "Olive-oil roasted light crunchy fox nuts seasoned with Himalayan pink salt.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/69f10d60-977e-4c9f-984a-f64fbe49810b.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-050",
    "productId": "MM-PRD-050",
    "name": "Phalwala Roasted & Salted Pistachios",
    "brand": "Phalwala",
    "categoryId": {
      "_id": "mm-cat-organic-healthy-living",
      "name": "Organic & Healthy Living",
      "slug": "organic-healthy-living"
    },
    "subcategory": "Dry Fruits",
    "sellingPrice": 59900,
    "mrp": 75000,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Healthy"
    ],
    "description": "Crisp California-grade lightly salted in-shell roasted pistachios.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9d68dd37afbd4253bf4453cf47eaff24.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-135",
    "productId": "MM-PRD-135",
    "name": "Whole Farm Premium Raw Peanuts",
    "brand": "Whole Farm",
    "categoryId": {
      "_id": "mm-cat-organic-healthy-living",
      "name": "Organic & Healthy Living",
      "slug": "organic-healthy-living"
    },
    "subcategory": "Dry Fruits",
    "sellingPrice": 4400,
    "mrp": 9000,
    "unit": "pack",
    "packageSize": "200 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "High Protein"
    ],
    "description": "Clean, bold raw groundnuts rich in plant protein for poha, chutney, and roasting.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/ddc53631-745a-49ba-bef9-56c102ebe385.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-136",
    "productId": "MM-PRD-136",
    "name": "Brill Roasted & Salted Pistachios",
    "brand": "Brill",
    "categoryId": {
      "_id": "mm-cat-organic-healthy-living",
      "name": "Organic & Healthy Living",
      "slug": "organic-healthy-living"
    },
    "subcategory": "Dry Fruits Snacks",
    "sellingPrice": 60900,
    "mrp": 93500,
    "unit": "pack",
    "packageSize": "250 g",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Healthy"
    ],
    "description": "Premium dry-roasted pistachios with a crisp, savoury crunch.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/e812b9c899f64dec8634d6a0eb8d52ca.png",
    "availableStock": 18,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-051",
    "productId": "MM-PRD-051",
    "name": "Zedex Natura Soothing Relief Cough Syrup",
    "brand": "Zedex",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Cough, Cold & Flu",
    "sellingPrice": 11900,
    "mrp": 14000,
    "unit": "bottle",
    "packageSize": "100 ml",
    "deliveryEta": "11 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Herbal honey-infused non-drowsy soothing relief for throat irritation and cough.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/f3682c2d-3a87-4719-b1af-d63170424bae.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-052",
    "productId": "MM-PRD-052",
    "name": "Eno Lemon Antacid",
    "brand": "Eno",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Digestive Care",
    "sellingPrice": 5900,
    "mrp": 6000,
    "unit": "pack",
    "packageSize": "30 g",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Fast-acting lemon fruit salt providing relief from acidity in 6 seconds.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/ea63c0f5-9871-46b2-9b84-bc9db0cfe85b.png",
    "availableStock": 42,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-137",
    "productId": "MM-PRD-137",
    "name": "Vicks Original Inhaler Keychain",
    "brand": "Vicks",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Cough, Cold & Flu",
    "sellingPrice": 6900,
    "mrp": 0,
    "unit": "piece",
    "packageSize": "0.5 ml",
    "deliveryEta": "10 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Instant cooling menthol & camphor nasal inhaler with handy keychain clip.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/ccc2e686-67aa-456a-ad60-83eada9c7586.png",
    "availableStock": 38,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-138",
    "productId": "MM-PRD-138",
    "name": "Bloomsberry Lambie Holder Hand Sanitizer",
    "brand": "Bloomsberry",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Masks & Sanitizers",
    "sellingPrice": 32500,
    "mrp": 42500,
    "unit": "bottle",
    "packageSize": "30 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "Bag-clip silicone holder with gentle moisturising travel hand sanitizer.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/b98d3403ffe74175977125ceb6b3a18d.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-139",
    "productId": "MM-PRD-139",
    "name": "Ayuvya Gut Hax Swarasa Juice",
    "brand": "Ayuvya",
    "categoryId": {
      "_id": "mm-cat-pharma-wellness",
      "name": "Pharma & Wellness",
      "slug": "pharma-wellness"
    },
    "subcategory": "Digestive Care",
    "sellingPrice": 28900,
    "mrp": 29900,
    "unit": "bottle",
    "packageSize": "500 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Ayurvedic herbal digestive tonic formulated for daily gut balance.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/103d71b0-1168-4916-a2d3-0ab3f33eaad9.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-053",
    "productId": "MM-PRD-053",
    "name": "Surf Excel Easy Wash Detergent Powder",
    "brand": "Surf Excel",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Detergents",
    "sellingPrice": 15200,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "1 kg",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Essential"
    ],
    "description": "Super-fine stain removal laundry powder that dissolves effortlessly in bucket or machine.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/a8210794-34d7-46df-a2f4-fcdbe0decbb3.png",
    "availableStock": 34,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-054",
    "productId": "MM-PRD-054",
    "name": "Harpic Disinfectant Liquid Toilet Cleaner - Original",
    "brand": "Harpic",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Toilet Cleaners",
    "sellingPrice": 18500,
    "mrp": 24500,
    "unit": "bottle",
    "packageSize": "1 ltr",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "10x better stain removal thick liquid cleaner killing 99.9% germs.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1770705263225-1744.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-055",
    "productId": "MM-PRD-055",
    "name": "Vim Lemon Dishwash Bar Pack of 4",
    "brand": "Vim",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Dishwashing",
    "sellingPrice": 10000,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "4 x 190 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Power of 100 lemons for spotless, grease-free mugs, tiffins, and cookware.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1777530277692-266.png",
    "availableStock": 32,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-140",
    "productId": "MM-PRD-140",
    "name": "Tide Deep Clean Washing Detergent Powder",
    "brand": "Tide",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Detergents",
    "sellingPrice": 29900,
    "mrp": 0,
    "unit": "pack",
    "packageSize": "3 kg",
    "deliveryEta": "13 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Value Pack"
    ],
    "description": "Jasmine & rose scented deep-clean detergent for bright whites and colours.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/724be561-72f4-4a6a-8e19-4a8a502d362c.png",
    "availableStock": 22,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-141",
    "productId": "MM-PRD-141",
    "name": "Harpic Advanced Disinfectant Toilet Cleaner",
    "brand": "Harpic",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Toilet Cleaners",
    "sellingPrice": 12900,
    "mrp": 0,
    "unit": "bottle",
    "packageSize": "600 ml",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Fast-clinging hygienic formula for sparkling bathroom freshness.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1772682797673-247.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-142",
    "productId": "MM-PRD-142",
    "name": "Finish Powerball Ultimate Plus Dishwasher Tabs",
    "brand": "Finish",
    "categoryId": {
      "_id": "mm-cat-cleaning-essentials",
      "name": "Cleaning Essentials",
      "slug": "cleaning-essentials"
    },
    "subcategory": "Dishwashing",
    "sellingPrice": 162400,
    "mrp": 200000,
    "unit": "pack",
    "packageSize": "60 tabs",
    "deliveryEta": "13 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "All-in-one intensive grease-cutting dishwasher pods for diamond shine.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1782909629115-132.png",
    "availableStock": 12,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-143",
    "productId": "MM-PRD-143",
    "name": "Lauret Blanc Hardcover Diary (Navy Blue)",
    "brand": "Lauret Blanc",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Notebooks & Diaries",
    "sellingPrice": 34900,
    "mrp": 69900,
    "unit": "book",
    "packageSize": "1 pc",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": true,
    "tags": [
      "Great Deal"
    ],
    "description": "Refined matte-navy hardcover planner & journal with thick cream pages.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/f09a25783ece416cada5aa70f05393b0.png",
    "availableStock": 20,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-144",
    "productId": "MM-PRD-144",
    "name": "Wynhard Acrylic Marker Set (Multicolor)",
    "brand": "Wynhard",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Pens & Pencils",
    "sellingPrice": 28900,
    "mrp": 100000,
    "unit": "box",
    "packageSize": "24 pcs",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal"
    ],
    "description": "24 vibrant opaque acrylic paint markers for posters, notebooks, and studio projects.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/9e18762e-9083-4eb0-803e-0bb448657285.png",
    "availableStock": 18,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-145",
    "productId": "MM-PRD-145",
    "name": "D-FIX Nano Magic Double Sided Tape (3 m)",
    "brand": "D-FIX",
    "categoryId": {
      "_id": "mm-cat-home-office",
      "name": "Home & Office",
      "slug": "home-office"
    },
    "subcategory": "Glue & Tape",
    "sellingPrice": 16500,
    "mrp": 19900,
    "unit": "piece",
    "packageSize": "1 pc",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Heavy-duty washable, residue-free transparent mounting tape for dorm walls.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/3e3c43a5-8fce-4e5d-97a5-2dc1f83bc19b.png",
    "availableStock": 26,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-146",
    "productId": "MM-PRD-146",
    "name": "Santoor Sandal & Turmeric Soap Pack of 4",
    "brand": "Santoor",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Bathing Soaps",
    "sellingPrice": 16600,
    "mrp": 21500,
    "unit": "pack",
    "packageSize": "4 x 125 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Great Deal",
      "Value Pack"
    ],
    "description": "Sandalwood and turmeric enriched moisturising bathing bars.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/0de0950a-c1ac-493c-91e1-09b7212a6aa9.png",
    "availableStock": 30,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-147",
    "productId": "MM-PRD-147",
    "name": "Sensodyne Deep Clean Sensitive Toothpaste",
    "brand": "Sensodyne",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Oral Care",
    "sellingPrice": 13100,
    "mrp": 14500,
    "unit": "tube",
    "packageSize": "70 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [],
    "description": "Dentist-recommended daily sensitivity protection with foam-boost freshness.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/026edee3-ef78-4d7b-98f0-26bf823b7b6b.png",
    "availableStock": 28,
    "isActive": true,
    "isShowcaseFallback": true
  },
  {
    "_id": "mm-prd-148",
    "productId": "MM-PRD-148",
    "name": "Vaseline Original Petroleum Jelly",
    "brand": "Vaseline",
    "categoryId": {
      "_id": "mm-cat-personal-care",
      "name": "Personal Care",
      "slug": "personal-care"
    },
    "subcategory": "Body Lotions & Oils",
    "sellingPrice": 10400,
    "mrp": 0,
    "unit": "jar",
    "packageSize": "40 g",
    "deliveryEta": "12 mins",
    "isVeg": true,
    "isFeatured": false,
    "tags": [
      "Essential"
    ],
    "description": "Triple-purified protective healing jelly that locks in moisture for dry skin and lips.",
    "image": "https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=900/da/cms-assets/cms/product/rc-upload-1781509789125-352.png",
    "availableStock": 36,
    "isActive": true,
    "isShowcaseFallback": true
  }
];
