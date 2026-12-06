import mongoose from 'mongoose';
import { jsonId } from '../utils/jsonId.js';

const { ObjectId } = mongoose.Schema.Types;

const packageSchema = new mongoose.Schema(
  {
    providerId: { type: ObjectId, ref: 'User', required: true, index: true },
    destinationId: { type: ObjectId, ref: 'Destination', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    durationDays: { type: Number, required: true, min: 1, max: 60 },
    price: { type: Number, required: true, min: 1 },
    capacity: { type: Number, required: true, min: 1 }, // seats per departure date
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    inclusions: { type: [String], default: [] },
    images: { type: [String], default: [] },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);
jsonId(packageSchema);

export default mongoose.model('Package', packageSchema);
