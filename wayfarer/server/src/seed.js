// Demo data: the same users, destinations and packages the frontend used to ship with.
//   npm run seed        wipes the collections and loads the demo data again
// The server also calls seedIfEmpty() on start-up (AUTO_SEED=true), which only fills an empty database.
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { config } from './config/index.js';
import User from './models/User.js';
import Destination from './models/Destination.js';
import Package from './models/Package.js';
import Trip from './models/Trip.js';
import Booking from './models/Booking.js';
import Review from './models/Review.js';
import Saved from './models/Saved.js';

const img = (seed, w = 900, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

const DEMO_USERS = [
  { key: 'admin', name: 'Site Admin', email: 'admin@wayfarer.com', password: 'admin123', role: 'admin' },
  { key: 'provider', name: 'Himalaya Trails', email: 'provider@wayfarer.com', password: 'provider123', role: 'provider', phone: '9876500001' },
  { key: 'traveller', name: 'Asha Verma', email: 'traveller@wayfarer.com', password: 'traveller123', role: 'traveller', phone: '9876500002', preferences: 'Mountains, slow travel, vegetarian food' },
];

const DESTINATIONS = [
  { key: 'goa', name: 'Goa', category: 'Beach', bestSeason: 'Nov – Feb', images: [img('goa1'), img('goa2')], description: 'Long beaches, Portuguese-era churches and a relaxed night scene. North Goa is lively; South Goa is quiet and slow.' },
  { key: 'manali', name: 'Manali', category: 'Mountain', bestSeason: 'Mar – Jun, Dec – Jan', images: [img('manali1'), img('manali2')], description: 'A Himalayan valley town with apple orchards, river rafting, snow trips to Solang and the road to Rohtang.' },
  { key: 'jaipur', name: 'Jaipur', category: 'Heritage', bestSeason: 'Oct – Mar', images: [img('jaipur1'), img('jaipur2')], description: 'The Pink City: Amber Fort, City Palace, bazaars for block prints and jewellery, and excellent street food.' },
  { key: 'kerala', name: 'Kerala Backwaters', category: 'Nature', bestSeason: 'Sep – Mar', images: [img('kerala1'), img('kerala2')], description: 'Houseboats through Alleppey canals, spice plantations in Munnar and Ayurvedic retreats.' },
  { key: 'leh', name: 'Leh–Ladakh', category: 'Adventure', bestSeason: 'Jun – Sep', images: [img('leh1'), img('leh2')], description: 'High-altitude desert, Pangong Lake, monasteries and some of the best road trips in the world.' },
  { key: 'varanasi', name: 'Varanasi', category: 'Spiritual', bestSeason: 'Oct – Mar', images: [img('varanasi1'), img('varanasi2')], description: 'Ancient ghats on the Ganga, the evening aarti, narrow lanes and old temples.' },
];

const PACKAGES = [
  { dest: 'goa', title: 'Goa Beach Escape', durationDays: 4, price: 14500, capacity: 12, inclusions: ['3 nights beach resort', 'Daily breakfast', 'Airport transfers', 'North Goa sightseeing'], images: [img('goapk1'), img('goapk2')], description: 'Four easy days on the sand with one guided sightseeing day.' },
  { dest: 'manali', title: 'Manali Snow & Rafting', durationDays: 5, price: 18900, capacity: 10, inclusions: ['4 nights hotel', 'Breakfast and dinner', 'Solang Valley visit', 'Beas river rafting'], images: [img('manalipk1'), img('manalipk2')], description: 'Snow play, river rafting and mountain walks in a small group.' },
  { dest: 'jaipur', title: 'Royal Jaipur Weekend', durationDays: 3, price: 9800, capacity: 15, inclusions: ['2 nights heritage haveli', 'Guided Amber Fort tour', 'Local food walk'], images: [img('jaipurpk1'), img('jaipurpk2')], description: 'Forts, palaces and bazaars in a tight weekend plan.' },
  { dest: 'kerala', title: 'Backwater Houseboat Stay', durationDays: 4, price: 21500, capacity: 8, inclusions: ['1 night private houseboat', '2 nights Munnar resort', 'All meals on houseboat', 'Spice plantation walk'], images: [img('keralapk1'), img('keralapk2')], description: 'Slow water days in Alleppey followed by tea hills in Munnar.' },
  { dest: 'leh', title: 'Ladakh Highlands Circuit', durationDays: 7, price: 34900, capacity: 8, inclusions: ['6 nights hotels and camps', 'Pangong and Nubra visits', 'Inner-line permits', 'Oxygen support'], images: [img('lehpk1'), img('lehpk2')], description: 'Seven days over high passes with acclimatisation built in.' },
  { dest: 'varanasi', title: 'Varanasi Ghats & Aarti', durationDays: 3, price: 8200, capacity: 14, inclusions: ['2 nights ghat-side stay', 'Sunrise boat ride', 'Evening aarti seating'], images: [img('varpk1'), img('varpk2')], description: 'Sunrise boat rides, old-city walks and the evening aarti.' },
];

export async function loadDemoData() {
  const users = {};
  for (const { key, password, ...u } of DEMO_USERS) {
    users[key] = await User.create({ ...u, passwordHash: await User.hash(password) });
  }
  const dests = {};
  for (const { key, ...d } of DESTINATIONS) dests[key] = await Destination.create(d);
  for (const { dest, ...p } of PACKAGES) {
    await Package.create({ ...p, providerId: users.provider._id, destinationId: dests[dest]._id, status: 'active' });
  }
}

export async function seedIfEmpty() {
  if ((await User.estimatedDocumentCount()) > 0) return false;
  await loadDemoData();
  console.log('Empty database detected: loaded demo users, destinations and packages.');
  return true;
}

export async function resetAndSeed() {
  await Promise.all([User, Destination, Package, Trip, Booking, Review, Saved].map((m) => m.deleteMany({})));
  await loadDemoData();
}

// Run directly: `npm run seed`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await mongoose.connect(config.mongoUri);
    await resetAndSeed();
    console.log('Database reset. Demo logins: admin@wayfarer.com / admin123, provider@wayfarer.com / provider123, traveller@wayfarer.com / traveller123');
  } catch (e) {
    console.error('Seeding failed:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
