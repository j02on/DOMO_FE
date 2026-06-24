import 'dotenv/config';
import {
  buildSeedRooms,
  buildSeedReviews,
  getRoomIntro,
  getSeedReviewCount,
  recomputeRoomStats,
} from '../server/store.js';
import { getDb } from '../server/mongo.js';

async function main() {
  const db = await getDb();
  const rooms = db.collection('rooms');
  const reviews = db.collection('reviews');

  const roomCount = await rooms.countDocuments();
  if (roomCount === 0) {
    await rooms.insertMany(buildSeedRooms());
  }

  await reviews.deleteMany({});

  const allRooms = await rooms.find().toArray();
  const seedReviews = allRooms.flatMap((room, index) =>
    buildSeedReviews(room.id, getSeedReviewCount(index), getRoomIntro(room.gender, index)),
  );

  const chunkSize = 1000;
  for (let index = 0; index < seedReviews.length; index += chunkSize) {
    await reviews.insertMany(seedReviews.slice(index, index + chunkSize));
  }

  for (const room of allRooms) {
    await recomputeRoomStats(room.id, db);
  }
  // eslint-disable-next-line no-console
  console.log(`[domo-ai] reseeded reviews: ${seedReviews.length}`);
}

void main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[domo-ai] reseed failed', error);
  process.exit(1);
});
