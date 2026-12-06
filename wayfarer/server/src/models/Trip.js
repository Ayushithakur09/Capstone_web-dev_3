import mongoose from 'mongoose';
import { toClient } from '../utils/jsonId.js';

const { ObjectId } = mongoose.Schema.Types;

// One activity inside a trip. Array order is the display order within a day.
const itemSchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true, min: 1 },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  location: { type: String, default: '' },
  time: { type: String, default: '' },
  notes: { type: String, default: '' },
});

const tripSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    destinationId: { type: ObjectId, ref: 'Destination', required: true },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true },
    travellers: { type: Number, required: true, min: 1 },
    items: { type: [itemSchema], default: [] },
  },
  { timestamps: true }
);

tripSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    ret.items = (ret.items || []).map((i) => {
      if (i._id) {
        i.id = String(i._id);
        delete i._id;
      }
      return i;
    });
    return toClient(doc, ret);
  },
});

export default mongoose.model('Trip', tripSchema);
