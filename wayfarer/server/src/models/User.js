import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { toClient } from '../utils/jsonId.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['traveller', 'provider', 'admin'], default: 'traveller', index: true },
    phone: { type: String, default: '' },
    preferences: { type: String, default: '' },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    delete ret.passwordHash; // never leaves the server
    return toClient(doc, ret);
  },
});

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hash = (plain) => bcrypt.hash(plain, 10);

export default mongoose.model('User', userSchema);
