import mongoose from 'mongoose';
import { toClient } from '../utils/jsonId.js';

const { ObjectId } = mongoose.Schema.Types;

// A traveller's saved (hearted) destination.
const savedSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    destinationId: { type: ObjectId, ref: 'Destination', required: true },
  },
  { timestamps: true }
);
savedSchema.index({ userId: 1, destinationId: 1 }, { unique: true });
savedSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    toClient(doc, ret);
    delete ret.id; // the frontend only needs { userId, destinationId }
    return ret;
  },
});

export default mongoose.model('Saved', savedSchema);
