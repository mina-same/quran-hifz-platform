import { Schema, model, Document } from 'mongoose';

export interface ITeacher extends Document {
  name: string;
  specialty: string;
  phone?: string;
  rating: string;
  status: 'active' | 'inactive';
  /** Set when deleted from the UI: the record is kept and listed in the admin draft center. */
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teacherSchema = new Schema<ITeacher>(
  {
    name:      { type: String, required: true, trim: true },
    specialty: { type: String, default: 'تحفيظ القرآن الكريم' },
    phone:     { type: String, trim: true },
    rating:    { type: String, default: '٤.٨ / ٥' },
    status:    { type: String, enum: ['active', 'inactive'], default: 'active' },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

export const Teacher = model<ITeacher>('Teacher', teacherSchema);
