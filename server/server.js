import dotenv from 'dotenv';
import { randomBytes } from 'node:crypto';
import app from './app.js';
import connectDB from './config/db.js';
import { Server } from 'socket.io';
import User from './models/User.js';
import { Item, Table } from './models/dine.js';

async function seed() {
  for (const role of ['admin', 'waiter', 'kitchen']) {
    const email = `${role}@dineflow.com`;
    const existing = await User.findOne({ email });
    if (existing) {
      existing.name = role[0].toUpperCase() + role.slice(1);
      existing.role = role;
      existing.isActive = true;
      existing.password = 'demo123';
      await existing.save();
    } else {
      await User.create({ name: role[0].toUpperCase() + role.slice(1), email, password: 'demo123', role });
    }
  }

  const dishes = [
    ['Truffle Mushroom Soup', 'Starter', 260, 'Earthy mushrooms finished with cream and truffle oil.', 'https://images.unsplash.com/photo-1547592180-85f173990554', true],
    ['Crispy Corn Pepper', 'Starter', 220, 'Golden sweet corn tossed with peppers and herbs.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Indo-Chinese%20crispy%20corn%20starter%20garnished%20with%20spring%20onions%20and%20carved%20beetroot%20on%20a%20white%20platter%20in%20India%2002.jpg?width=900', true],
    ['Paneer Tikka', 'Starter', 320, 'Charred cottage cheese with peppers and house spices.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Panir%20Tikka%20Indian%20cheese%20grilled.jpg?width=900', true],
    ['Margherita Pizza', 'Pizza', 420, 'San Marzano tomato, fresh mozzarella and basil.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Margherita%20pizza%20on%20plate.jpg?width=900', true],
    ['Smoked Chicken Pizza', 'Pizza', 560, 'Wood-fired chicken, onion, peppers and mozzarella.', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38', false],
    ['Forest Mushroom Risotto', 'Main', 480, 'Creamy arborio rice with wild mushrooms and parmesan.', 'https://images.unsplash.com/photo-1476124369491-e7addf5db371', true],
    ['Royal Veg Biryani', 'Main', 390, 'Aromatic basmati rice with vegetables and saffron.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Vegetable%20Biryani%20IMG%20001.jpg?width=900', true],
    ['Butter Chicken', 'Main', 540, 'Tender chicken in a velvety tomato and butter gravy.', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398', false],
    ['Dal Makhani', 'Main', 340, 'Slow-cooked black lentils finished with cultured butter.', 'https://images.unsplash.com/photo-1546833999-b9f581a1996d', true],
    ['Garlic Butter Naan', 'Bread', 120, 'Soft tandoor bread brushed with garlic butter.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Garlic%20naan%201.jpg?width=900', true],
    ['Lime & Mint Cooler', 'Drink', 180, 'Fresh lime, mint and sparkling soda.', 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Mint%20Lime%20Soda.jpg?width=900', true],
    ['Mango Lassi', 'Drink', 210, 'Classic chilled yogurt drink blended with mango.', 'https://images.unsplash.com/photo-1623065422902-30a2d299bbe4', true],
    ['Andhra Special Meals', 'Meals', 420, 'Steamed rice served with a generous selection of Andhra curries, pickles, crisp papad, and a traditional sweet.', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Vegetarian_Andhra_Meal.jpg/1280px-Vegetarian_Andhra_Meal.jpg', true],
    ['Chocolate Torte', 'Dessert', 290, 'Dark chocolate torte with vanilla cream.', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587', true],
    ['Gulab Jamun', 'Dessert', 190, 'Warm milk dumplings soaked in cardamom syrup.', 'https://images.unsplash.com/photo-1666190094760-4f0d0b2e9e4c', true],
  ];
  for (const [name, category, price, description, image, isVegetarian] of dishes) {
    await Item.updateOne(
      { name },
      { $set: { name, category, price, description, image, isVegetarian, available: true } },
      { upsert: true }
    );
  }

  await Table.collection.dropIndex('table_number_1').catch(() => {});
  await Table.deleteMany({ $or: [{ number: { $exists: false } }, { number: null }] });
  for (const [number, seats] of [[1, 2], [2, 2], [3, 4], [4, 4], [5, 6], [6, 8]]) {
    await Table.updateOne({ number }, { $setOnInsert: { number, seats, status: 'Free' } }, { upsert: true });
  }

  const tablesWithoutQr = await Table.find({
    $or: [{ qrToken: { $exists: false } }, { qrToken: null }, { qrToken: '' }],
  }).select('+qrToken');
  for (const table of tablesWithoutQr) {
    table.qrToken = randomBytes(32).toString('hex');
    await table.save();
  }
}



// Load Environment Variables
dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB().then(async () => {
  await seed();
  // Start server after successful db connection
  const server = app.listen(PORT, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
  app.set('io', new Server(server));
}).catch((err) => {
  console.error(`Database connection failed: ${err.message}`);
  process.exit(1);
});
