import mongoose from 'mongoose';
import { jsonId } from '../utils/jsonId.js';

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    bestSeason: { type: String, default: '' },
    images: { type: [String], default: [] },
    description: { type: String, required: true, maxlength: 2000 },
  },
  { timestamps: true }
);
jsonId(destinationSchema);

export default mongoose.model('Destination', destinationSchema);
