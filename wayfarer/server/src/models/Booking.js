import mongoose from 'mongoose';
import { jsonId } from '../utils/jsonId.js';
import { BOOKING_STATUSES } from '../utils/rules.js';

const { ObjectId } = mongoose.Schema.Types;

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true },
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    packageId: { type: ObjectId, ref: 'Package', required: true, index: true },
    providerId: { type: ObjectId, ref: 'User', required: true, index: true },
    tripId: { type: ObjectId, ref: 'Trip', default: null },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true },
    travellers: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true, min: 0 }, // price x travellers, always computed on the server
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending', index: true },
    paymentStatus: { type: String, enum: ['paid', 'failed', 'refunded'], required: true },
    note: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);
bookingSchema.index({ packageId: 1, startDate: 1, status: 1 }); // seat counting
jsonId(bookingSchema);

export default mongoose.model('Booking', bookingSchema);
