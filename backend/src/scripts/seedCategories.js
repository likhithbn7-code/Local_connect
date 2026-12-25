/**
 * Optional idempotent seed script for core Local Connect service categories.
 * Run manually with: npm run seed:categories
 * Safe to run multiple times — existing categories are never overwritten.
 */
const { connectDB, disconnectDB } = require('../config/db');
const Category = require('../models/Category');
const { toSlug } = require('../models/Category');

const DEFAULT_CATEGORIES = [
  {
    name: 'Electrical',
    icon: 'electrical_services',
    description: 'Wiring, lighting, switchboards, fans, and electrical safety repairs.',
  },
  {
    name: 'Plumbing',
    icon: 'plumbing',
    description: 'Leak repairs, pipe installations, bathroom fittings, and drain cleaning.',
  },
  {
    name: 'Cleaning',
    icon: 'cleaning_services',
    description: 'Home deep cleaning, kitchen & bathroom sanitization, and sofa cleaning.',
  },
  {
    name: 'Carpentry',
    icon: 'carpenter',
    description: 'Furniture repair, door/lock fitting, custom shelves, and woodwork.',
  },
  {
    name: 'AC & Appliances',
    icon: 'ac_unit',
    description: 'AC servicing, refrigerator, washing machine, and microwave repairs.',
  },
  {
    name: 'Mechanic',
    icon: 'build',
    description: 'Two-wheeler and car diagnostics, battery jump-starts, and roadside help.',
  },
  {
    name: 'Painting',
    icon: 'format_paint',
    description: 'Interior and exterior wall painting, touch-ups, and waterproofing.',
  },
  {
    name: 'Pest Control',
    icon: 'pest_control',
    description: 'Safe residential pest, termite, and mosquito control treatments.',
  },
];

async function seedCategories() {
  const connected = await connectDB();
  if (!connected) {
    process.exitCode = 1;
    return;
  }

  let created = 0;
  let skipped = 0;

  for (const item of DEFAULT_CATEGORIES) {
    const slug = toSlug(item.name);
    const result = await Category.updateOne(
      { slug },
      { $setOnInsert: { ...item, slug, isActive: true } },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      created += 1;
    } else {
      skipped += 1;
    }
  }

  console.log(`[SEED] Categories complete — created: ${created}, already existed: ${skipped}.`);
  await disconnectDB();
}

seedCategories().catch(async (err) => {
  console.error('[SEED] Failed to seed categories:', err.message);
  await disconnectDB();
  process.exit(1);
});
