const bcrypt = require('bcryptjs');
const db = require('./database');
const UserRepository = require('../repositories/UserRepository');
const CustomerRepository = require('../repositories/CustomerRepository');
const OrderRepository = require('../repositories/OrderRepository');

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Priya', 'Aditya', 'Diya', 'Vikram', 'Neha', 'Kabir', 'Riya',
  'John', 'Emily', 'Michael', 'Sarah', 'David', 'Jessica', 'James', 'Emma', 'Daniel', 'Olivia',
  'Dev', 'Ishita', 'Arjun', 'Kavya', 'Rahul', 'Sneha', 'Abhishek', 'Pooja', 'Siddharth', 'Meera'
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta', 'Verma', 'Das', 'Mehta', 'Reddy', 'Joshi',
  'Smith', 'Johnson', 'Brown', 'Taylor', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Thomas', 'Jackson',
  'Sen', 'Roy', 'Nair', 'Iyer', 'Pillai', 'Rao', 'Choudhury', 'Kapoor', 'Malhotra', 'Bose'
];

const CITIES = [
  'Mumbai', 'Bangalore', 'Delhi', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad',
  'New York', 'San Francisco', 'London', 'Sydney', 'Dubai', 'Singapore'
];

const SOURCES = ['Instagram', 'Google Search', 'Facebook Ads', 'Referral', 'Direct', 'YouTube', 'TikTok'];

const CATEGORIES = {
  'Beauty': ['Lipstick', 'Foundation', 'Eyeliner', 'Mascara', 'Blush', 'Makeup Brush Set'],
  'Skincare': ['Moisturizer', 'Sunscreen', 'Vitamin C Serum', 'Face Wash', 'Toner', 'Night Cream'],
  'Apparel': ['T-Shirt', 'Jeans', 'Summer Dress', 'Hoodie', 'Jacket', 'Sneakers', 'Socks'],
  'Fitness': ['Yoga Mat', 'Dumbbells', 'Resistance Bands', 'Protein Shaker', 'Water Bottle', 'Gym Bag'],
  'Electronics': ['Wireless Earbuds', 'Smart Watch', 'Phone Charger', 'Power Bank', 'Bluetooth Speaker']
};

const GENDERS = ['Male', 'Female', 'Non-binary'];

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function seed() {
  console.log("🚀 Starting database seeding process...");

  // Initialize DB connection check
  const isPostgresConnected = await db.checkDbConnection();
  const usePrisma = db.getUsePrisma();
  console.log(`📂 Seeding target: ${usePrisma ? 'PostgreSQL (via Prisma)' : 'Local JSON Database (db.json)'}`);

  // 1. Seed Default User
  console.log("👤 Seeding default user...");
  const defaultEmail = 'demo@shopperflow.ai';
  const existingUser = await UserRepository.findByEmail(defaultEmail);
  if (!existingUser) {
    const hashedPassword = await bcrypt.hash('password123', 10);
    await UserRepository.create({
      email: defaultEmail,
      password: hashedPassword,
      name: 'Alex Mercer',
      role: 'marketer'
    });
    console.log(`✅ Default user created: ${defaultEmail} / password123`);
  } else {
    console.log("ℹ️ Default user already exists.");
  }

  // Check if we already have customers seeded (to avoid duplicate runs)
  const existingCustomers = await CustomerRepository.findAll();
  if (existingCustomers.length > 50) {
    console.log(`ℹ️ Database already has ${existingCustomers.length} customers. Skipping seed generation.`);
    return;
  }

  // Clear existing items in memory db if offline to avoid bloat
  if (!usePrisma) {
    db.memoryDb.clearAll();
    // Recreate user after clear
    const hashedPassword = await bcrypt.hash('password123', 10);
    await UserRepository.create({
      email: defaultEmail,
      password: hashedPassword,
      name: 'Alex Mercer',
      role: 'marketer'
    });
  }

  // 2. Generate Customers & Orders
  console.log("👥 Generating 1,000+ customers and 5,000+ orders...");
  
  const customerList = [];
  const orderList = [];

  const customerCount = 1050; // Ensure 1000+
  const targetOrderCount = 5200; // Ensure 5000+
  
  // To reach 5200 orders from 1050 customers, average order count is ~5.
  // We'll pre-generate order allocations to hit the target.
  const orderDistribution = [];
  let ordersAssigned = 0;
  
  for (let i = 0; i < customerCount; i++) {
    // Distribute orders: some have 1-2, some have 3-5, a few have 6-12 (loyalists)
    let count = 1;
    const rand = Math.random();
    if (rand > 0.95) {
      count = randomRange(8, 15);
    } else if (rand > 0.75) {
      count = randomRange(4, 7);
    } else if (rand > 0.3) {
      count = randomRange(2, 3);
    }
    orderDistribution.push(count);
    ordersAssigned += count;
  }

  // Adjust to reach target orders
  while (ordersAssigned < targetOrderCount) {
    const idx = randomRange(0, customerCount - 1);
    orderDistribution[idx]++;
    ordersAssigned++;
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 180); // Orders in the last 180 days

  // Loop to build customers
  for (let i = 0; i < customerCount; i++) {
    const customerId = usePrisma ? undefined : `cust_${Math.random().toString(36).substring(2, 9)}`;
    const firstName = randomChoice(FIRST_NAMES);
    const lastName = randomChoice(LAST_NAMES);
    const name = `${firstName} ${lastName}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${randomRange(100, 9999)}@example.com`;
    const phone = `+91 ${randomRange(60000, 99999)} ${randomRange(10000, 99999)}`;
    const gender = randomChoice(GENDERS);
    const age = randomRange(18, 65);
    const city = randomChoice(CITIES);
    const acquisitionSource = randomChoice(SOURCES);
    
    // Choose 1-3 preferred categories
    const preferredCatsCount = randomRange(1, 3);
    const prefs = [];
    const catKeys = Object.keys(CATEGORIES);
    while (prefs.length < preferredCatsCount) {
      const c = randomChoice(catKeys);
      if (!prefs.includes(c)) prefs.push(c);
    }

    const customerOrdersCount = orderDistribution[i];
    let customerRevenue = 0;
    let lastPurchaseDate = null;

    // Generate orders for this customer
    for (let o = 0; o < customerOrdersCount; o++) {
      const category = randomChoice(prefs);
      const product = randomChoice(CATEGORIES[category]);
      
      let price = 0;
      if (category === 'Beauty') price = randomRange(500, 4500);
      else if (category === 'Skincare') price = randomRange(800, 6000);
      else if (category === 'Apparel') price = randomRange(1000, 9000);
      else if (category === 'Fitness') price = randomRange(800, 15000);
      else if (category === 'Electronics') price = randomRange(1500, 35000);

      // Convert to Rupees values
      customerRevenue += price;

      // Random date between 180 days ago and today
      const orderDate = new Date(startDate.getTime() + Math.random() * (Date.now() - startDate.getTime()));
      if (!lastPurchaseDate || orderDate > lastPurchaseDate) {
        lastPurchaseDate = orderDate;
      }

      orderList.push({
        id: usePrisma ? undefined : `ord_${Math.random().toString(36).substring(2, 9)}`,
        customerId,
        revenue: price,
        orderDate,
        category,
        productName: product,
        tempIndex: i
      });
    }

    customerList.push({
      id: customerId,
      name,
      email,
      phone,
      gender,
      age,
      city,
      preferences: prefs,
      lifetimeValue: customerRevenue,
      orderCount: customerOrdersCount,
      lastPurchaseDate,
      acquisitionSource,
      // Store temporary array index to match orders to customers later if database ids are generated
      tempIndex: i
    });
  }

  // 3. Write data to database
  if (usePrisma) {
    console.log("⚡ Inserting customers into PostgreSQL...");
    // For Prisma, we insert customers in batches or one-by-one to avoid payload limits
    // and retrieve database-generated IDs for linking orders
    const batchSize = 100;
    const createdCustomers = [];
    
    for (let i = 0; i < customerList.length; i += batchSize) {
      const batch = customerList.slice(i, i + batchSize);
      // We do them individually or in transactions. Since we need the IDs, we map
      const promises = batch.map(async (c) => {
        const { tempIndex, ...customerData } = c;
        const created = await db.prisma.customer.create({ data: customerData });
        createdCustomers.push({ ...created, tempIndex });
      });
      await Promise.all(promises);
      console.log(`   Seeded customers ${Math.min(i + batchSize, customerList.length)} / ${customerList.length}`);
    }

    console.log("⚡ Inserting orders linked to PostgreSQL customers...");
    // Link order.customerId to the generated UUID
    const mappedOrders = orderList.map(o => {
      // Find customer by tempIndex
      const matchingCustomer = customerList.find((c, idx) => idx === o.tempIndex || c.tempIndex === o.tempIndex);
      // Wait, let's find the created customer
      const dbCustomer = createdCustomers.find(dc => dc.tempIndex === matchingCustomer.tempIndex);
      return {
        revenue: o.revenue,
        orderDate: o.orderDate,
        category: o.category,
        productName: o.productName,
        customerId: dbCustomer.id
      };
    });

    for (let i = 0; i < mappedOrders.length; i += batchSize) {
      const batch = mappedOrders.slice(i, i + batchSize);
      await db.prisma.order.createMany({ data: batch });
    }
    console.log(`✅ Successfully seeded ${createdCustomers.length} customers and ${mappedOrders.length} orders into PostgreSQL.`);
  } else {
    // For In-Memory database
    console.log("💾 Inserting into memoryDb JSON...");
    
    // Insert customers
    const seededCustomers = await CustomerRepository.createMany(
      customerList.map(({ tempIndex, ...c }) => c)
    );

    // Map orders to generated customer IDs
    const mappedOrders = orderList.map((o, idx) => {
      // Customer is at index o.tempIndex
      const customer = seededCustomers[o.tempIndex];
      return {
        ...o,
        customerId: customer.id
      };
    });

    await OrderRepository.createMany(mappedOrders);
    console.log(`✅ Successfully seeded ${seededCustomers.length} customers and ${mappedOrders.length} orders in db.json.`);
  }
}

// Support executing directly from terminal
if (require.main === module) {
  seed()
    .then(() => {
      console.log("🎉 Seeding completed successfully!");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ Seeding failed:", err);
      process.exit(1);
    });
}

module.exports = seed;
