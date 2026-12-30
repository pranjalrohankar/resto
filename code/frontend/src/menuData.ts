export type Food = {
  id: number;
  name: string;
  price: number;
  halfPrice?: number;
  fullPrice?: number;
  category: string;
  image: string;
  available: boolean;
  station: string;
  veg?: boolean;
  description?: string;
};

const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=80`;

export const djCafeMenu: Food[] = [
  // MAGGI SPECIALS
  { id: 1, name: 'Plain Maggi', price: 50, category: 'Maggi Specials', station: 'Maggi Counter', veg: true, available: true, description: 'Classic hot & comforting Maggi noodles.', image: photo('photo-1612929633738-8fe44f7ec841') },
  { id: 2, name: 'Masala Maggi', price: 60, category: 'Maggi Specials', station: 'Maggi Counter', veg: true, available: true, description: 'Extra spiced masala Maggi tossed fresh.', image: photo('photo-1585032226651-759b368d7246') },
  { id: 3, name: 'Vegetable Maggi', price: 70, category: 'Maggi Specials', station: 'Maggi Counter', veg: true, available: true, description: 'Loaded with crisp garden veggies & masala.', image: photo('photo-1569718212165-3a8278d5f624') },
  { id: 4, name: 'Egg Maggi', price: 80, category: 'Maggi Specials', station: 'Maggi Counter', veg: false, available: true, description: 'Scrambled egg tossed with signature masala Maggi.', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 5, name: 'Cheese Maggi', price: 90, category: 'Maggi Specials', station: 'Maggi Counter', veg: true, available: true, description: 'Creamy melted cheese over steaming masala Maggi.', image: photo('photo-1555126634-323283e090fa') },

  // EGGS & SIDES
  { id: 6, name: 'Boiled Egg', price: 20, category: 'Eggs & Sides', station: 'Hot Kitchen', veg: false, available: true, description: 'Freshly boiled egg served with salt & pepper.', image: photo('photo-1482049016688-2d3e1b311543') },
  { id: 7, name: 'Omelette', price: 50, category: 'Eggs & Sides', station: 'Hot Kitchen', veg: false, available: true, description: 'Fluffy masala omelette cooked to order.', image: photo('photo-1525351484163-7529414344d8') },
  { id: 8, name: 'Half Fry', price: 50, category: 'Eggs & Sides', station: 'Hot Kitchen', veg: false, available: true, description: 'Sunny-side up half fry with cracked pepper.', image: photo('photo-1525351484163-7529414344d8') },
  { id: 9, name: 'Egg Bhurji', price: 80, category: 'Eggs & Sides', station: 'Hot Kitchen', veg: false, available: true, description: 'Spicy Indian-style scrambled eggs with onions & herbs.', image: photo('photo-1482049016688-2d3e1b311543') },
  { id: 10, name: 'Single Pav', price: 5, category: 'Eggs & Sides', station: 'Hot Kitchen', veg: true, available: true, description: 'Soft butter-toasted pav.', image: photo('photo-1509440159596-0249088772ff') },

  // FRIES
  { id: 11, name: 'Salted Fries', price: 70, category: 'Fries', station: 'Fryer', veg: true, available: true, description: 'Golden crispy fries lightly dusted with sea salt.', image: photo('photo-1573080496219-bb080dd4f877') },
  { id: 12, name: 'Peri Peri Fries', price: 80, category: 'Fries', station: 'Fryer', veg: true, available: true, description: 'Crispy fries tossed in fiery peri peri spice.', image: photo('photo-1573080496219-bb080dd4f877') },

  // TEA & COFFEE
  { id: 13, name: 'Tea', price: 15, category: 'Tea & Coffee', station: 'Beverages', veg: true, available: true, description: 'Hot freshly brewed cutting chai.', image: photo('photo-1544787219-7f47ccb76574') },
  { id: 14, name: 'Hot Coffee', price: 30, category: 'Tea & Coffee', station: 'Beverages', veg: true, available: true, description: 'Rich aromatic hot cafe coffee.', image: photo('photo-1509042239860-f550ce710b93') },
  { id: 15, name: 'Cold Coffee', price: 60, category: 'Tea & Coffee', station: 'Beverages', veg: true, available: true, description: 'Chilled blended classic cold coffee.', image: photo('photo-1461023058943-07fcbe16d735') },
  { id: 16, name: 'Cold Coffee with Ice Cream', price: 70, category: 'Tea & Coffee', station: 'Beverages', veg: true, available: true, description: 'Classic cold coffee topped with a scoop of vanilla ice cream.', image: photo('photo-1461023058943-07fcbe16d735') },
  { id: 17, name: 'Thick Cold Coffee', price: 80, category: 'Tea & Coffee', station: 'Beverages', veg: true, available: true, description: 'Extra creamy, rich thick cold coffee shake.', image: photo('photo-1517701550927-30cf4ba1dba5') },

  // DJ'S WOK & BEATS — SOUPS (Half & Full)
  { id: 18, name: 'Veg Manchow Soup', price: 89, halfPrice: 89, fullPrice: 149, category: 'Soups', station: 'Wok & Soup', veg: true, available: true, description: 'Soy-garlic broth, finely diced veggies, crispy noodles', image: photo('photo-1547592166-23ac45744acd') },
  { id: 19, name: 'Hot & Sour Veg Soup', price: 99, halfPrice: 99, fullPrice: 159, category: 'Soups', station: 'Wok & Soup', veg: true, available: true, description: 'Tangy chili-vinegar broth, mushrooms, cabbage, tofu', image: photo('photo-1547592166-23ac45744acd') },
  { id: 20, name: 'Sweet Corn Veg Soup', price: 89, halfPrice: 89, fullPrice: 149, category: 'Soups', station: 'Wok & Soup', veg: true, available: true, description: 'Velvety corn kernel broth, spring onions', image: photo('photo-1547592166-23ac45744acd') },
  { id: 21, name: 'Lemon Coriander Soup', price: 99, halfPrice: 99, fullPrice: 159, category: 'Soups', station: 'Wok & Soup', veg: true, available: true, description: 'Light clear broth, fresh cilantro, bok choy, lime', image: photo('photo-1547592166-23ac45744acd') },
  { id: 22, name: 'Chicken Manchow Soup', price: 109, halfPrice: 109, fullPrice: 179, category: 'Soups', station: 'Wok & Soup', veg: false, available: true, description: 'Hearty chicken soy-garlic broth topped with crispy noodles', image: photo('photo-1547592166-23ac45744acd') },
  { id: 23, name: 'Hot & Sour Chicken Soup', price: 119, halfPrice: 119, fullPrice: 189, category: 'Soups', station: 'Wok & Soup', veg: false, available: true, description: 'Tangy spicy chicken soup with mushrooms & herbs', image: photo('photo-1547592166-23ac45744acd') },
  { id: 24, name: 'Chicken Sweet Corn Soup', price: 109, halfPrice: 109, fullPrice: 179, category: 'Soups', station: 'Wok & Soup', veg: false, available: true, description: 'Classic velvety sweet corn soup with shredded chicken', image: photo('photo-1547592166-23ac45744acd') },
  { id: 25, name: 'Lung Fung Chicken Soup', price: 129, halfPrice: 129, fullPrice: 199, category: 'Soups', station: 'Wok & Soup', veg: false, available: true, description: 'Rich thick chicken broth with egg ribbons & veggies', image: photo('photo-1547592166-23ac45744acd') },

  // DJ'S WOK & BEATS — STARTERS (Half & Full)
  { id: 26, name: 'Veg Manchurian (Dry/Gravy)', price: 129, halfPrice: 129, fullPrice: 219, category: 'Starters', station: 'Wok & Starters', veg: true, available: true, description: 'Crispy veggie dumplings tossed in soy-garlic sauce', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 27, name: 'Chilli Paneer (Dry/Gravy)', price: 149, halfPrice: 149, fullPrice: 249, category: 'Starters', station: 'Wok & Starters', veg: true, available: true, description: 'Wok-tossed cottage cheese with peppers & chilli sauce', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 28, name: 'Crispy Chilli Baby Corn', price: 139, halfPrice: 139, fullPrice: 229, category: 'Starters', station: 'Wok & Starters', veg: true, available: true, description: 'Crunchy golden baby corn glazed in spicy garlic sauce', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 29, name: 'Veg Spring Rolls (2/4 pcs)', price: 119, halfPrice: 119, fullPrice: 199, category: 'Starters', station: 'Wok & Starters', veg: true, available: true, description: 'Golden crisp rolls stuffed with wok-tossed veggies', image: photo('photo-1544025162-d76694265947') },
  { id: 30, name: 'Honey Chilli Potato', price: 129, halfPrice: 129, fullPrice: 209, category: 'Starters', station: 'Wok & Starters', veg: true, available: true, description: 'Crispy potato fingers tossed in sweet & spicy sesame glaze', image: photo('photo-1573080496219-bb080dd4f877') },
  { id: 31, name: 'Chicken Manchurian', price: 159, halfPrice: 159, fullPrice: 259, category: 'Starters', station: 'Wok & Starters', veg: false, available: true, description: 'Juicy chicken bites in signature Indo-Chinese Manchurian sauce', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 32, name: 'Chilli Chicken (Dry/Gravy)', price: 169, halfPrice: 169, fullPrice: 279, category: 'Starters', station: 'Wok & Starters', veg: false, available: true, description: 'Classic spicy chilli chicken with capsicum & spring onions', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 33, name: 'Chicken 65 / Dragon Chicken', price: 179, halfPrice: 179, fullPrice: 289, category: 'Starters', station: 'Wok & Starters', veg: false, available: true, description: 'Fiery wok-tossed chicken strips with cashews & red chillies', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 34, name: 'Chicken Lollipop (3/6 pcs)', price: 189, halfPrice: 189, fullPrice: 309, category: 'Starters', station: 'Wok & Starters', veg: false, available: true, description: 'Crispy spiced chicken drumettes served with Schezwan dip', image: photo('photo-1567188040759-fb8a883dc6d8') },
  { id: 35, name: 'Chicken Spring Rolls', price: 139, halfPrice: 139, fullPrice: 239, category: 'Starters', station: 'Wok & Starters', veg: false, available: true, description: 'Crispy spring rolls filled with savoury spiced chicken', image: photo('photo-1544025162-d76694265947') },

  // DJ'S WOK & BEATS — NOODLES (Half & Full)
  { id: 36, name: 'Veg Hakka Noodles', price: 129, halfPrice: 129, fullPrice: 219, category: 'Noodles', station: 'Wok & Noodles', veg: true, available: true, description: 'Classic wok-tossed julienned veggies & light soy', image: photo('photo-1585032226651-759b368d7246') },
  { id: 37, name: 'Schezwan Veg Noodles', price: 139, halfPrice: 139, fullPrice: 239, category: 'Noodles', station: 'Wok & Noodles', veg: true, available: true, description: 'Fiery house chili paste, toasted garlic', image: photo('photo-1585032226651-759b368d7246') },
  { id: 38, name: 'Burnt Garlic Veg Noodles', price: 149, halfPrice: 149, fullPrice: 249, category: 'Noodles', station: 'Wok & Noodles', veg: true, available: true, description: 'Fragrant golden garlic oil, scallions', image: photo('photo-1585032226651-759b368d7246') },
  { id: 39, name: 'Triple Schezwan Veg Noodles', price: 169, halfPrice: 169, fullPrice: 289, category: 'Noodles', station: 'Wok & Noodles', veg: true, available: true, description: 'Noodles, fried rice, crispy bits & gravy', image: photo('photo-1585032226651-759b368d7246') },
  { id: 40, name: 'Egg Hakka Noodles', price: 139, halfPrice: 139, fullPrice: 239, category: 'Noodles', station: 'Wok & Noodles', veg: false, available: true, description: 'Wok-tossed noodles with egg, veggies & soy', image: photo('photo-1585032226651-759b368d7246') },
  { id: 41, name: 'Chicken Hakka Noodles', price: 159, halfPrice: 159, fullPrice: 269, category: 'Noodles', station: 'Wok & Noodles', veg: false, available: true, description: 'Street-style wok-tossed chicken Hakka noodles', image: photo('photo-1585032226651-759b368d7246') },
  { id: 42, name: 'Schezwan Chicken Noodles', price: 169, halfPrice: 169, fullPrice: 289, category: 'Noodles', station: 'Wok & Noodles', veg: false, available: true, description: 'Chicken noodles tossed in fiery house Schezwan sauce', image: photo('photo-1585032226651-759b368d7246') },
  { id: 43, name: 'Triple Schezwan Chicken Noodles', price: 199, halfPrice: 199, fullPrice: 329, category: 'Noodles', station: 'Wok & Noodles', veg: false, available: true, description: 'Chicken noodles, fried rice, crispy bits & gravy', image: photo('photo-1585032226651-759b368d7246') },

  // DJ'S WOK & BEATS — RICE (Half & Full)
  { id: 44, name: 'Veg Fried Rice', price: 129, halfPrice: 129, fullPrice: 209, category: 'Rice', station: 'Wok & Rice', veg: true, available: true, description: 'Long-grain rice, fine diced veggies, scallions', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 45, name: 'Schezwan Veg Fried Rice', price: 139, halfPrice: 139, fullPrice: 229, category: 'Rice', station: 'Wok & Rice', veg: true, available: true, description: 'Spicy red chili-garlic toss', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 46, name: 'Burnt Garlic Veg Fried Rice', price: 149, halfPrice: 149, fullPrice: 249, category: 'Rice', station: 'Wok & Rice', veg: true, available: true, description: 'Aromatic garlic-infused rice', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 47, name: 'Triple Schezwan Veg Rice', price: 169, halfPrice: 169, fullPrice: 279, category: 'Rice', station: 'Wok & Rice', veg: true, available: true, description: 'Fried rice, noodles, crispy bits & gravy', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 48, name: 'Egg Fried Rice', price: 139, halfPrice: 139, fullPrice: 229, category: 'Rice', station: 'Wok & Rice', veg: false, available: true, description: 'Wok-tossed long-grain rice with scrambled egg', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 49, name: 'Chicken Fried Rice', price: 159, halfPrice: 159, fullPrice: 259, category: 'Rice', station: 'Wok & Rice', veg: false, available: true, description: 'Classic chicken fried rice with spring onions', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 50, name: 'Schezwan Chicken Fried Rice', price: 169, halfPrice: 169, fullPrice: 279, category: 'Rice', station: 'Wok & Rice', veg: false, available: true, description: 'Spicy red chili-garlic chicken fried rice', image: photo('photo-1603133872878-684f208fb84b') },
  { id: 51, name: 'Triple Schezwan Chicken Rice', price: 189, halfPrice: 189, fullPrice: 319, category: 'Rice', station: 'Wok & Rice', veg: false, available: true, description: 'Fried rice, noodles, crispy bits & chicken gravy', image: photo('photo-1603133872878-684f208fb84b') },
];

export const menuCategories = [
  'All',
  'Maggi Specials',
  'Eggs & Sides',
  'Fries',
  'Tea & Coffee',
  'Soups',
  'Starters',
  'Noodles',
  'Rice',
];

export const kitchenStations = [
  'Maggi Counter',
  'Hot Kitchen',
  'Fryer',
  'Beverages',
  'Wok & Soup',
  'Wok & Starters',
  'Wok & Noodles',
  'Wok & Rice',
];
