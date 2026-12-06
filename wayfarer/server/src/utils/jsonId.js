// Frontend objects use `id`; MongoDB uses `_id`. This turns every document into the frontend's shape.
export const toClient = (_doc, ret) => {
  ret.id = String(ret._id);
  delete ret._id;
  delete ret.__v;
  return ret;
};

export const jsonId = (schema) => {
  schema.set('toJSON', { versionKey: false, transform: toClient });
};
