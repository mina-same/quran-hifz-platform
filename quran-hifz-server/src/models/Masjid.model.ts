import { Schema, model, Document } from 'mongoose';

export type MasjidGender = 'male' | 'female';

export interface IMasjid extends Document {
  name: string;
  location: string;
  /** Drives the جامع (male) / دار (female) display label on the client —
   * the server stores and returns the raw value only. */
  gender: MasjidGender;
  /** Set when deleted from the UI: the record is kept and listed in the admin draft center. */
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const masjidSchema = new Schema<IMasjid>(
  {
    name:     { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    gender:   { type: String, enum: ['male', 'female'], required: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Masjid = model<IMasjid>('Masjid', masjidSchema);
