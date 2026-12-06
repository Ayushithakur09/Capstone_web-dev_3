import mongoose from 'mongoose';
import { jsonId } from '../utils/jsonId.js';

const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    bookingId: { type: ObjectId, ref: 'Booking', required: true, unique: true }, // one review per booking
    packageId: { type: ObjectId, ref: 'Package', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);
jsonId(reviewSchema);

export default mongoose.model('Review', reviewSchema);
