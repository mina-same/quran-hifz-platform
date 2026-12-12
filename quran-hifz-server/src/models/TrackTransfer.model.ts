import { Schema, model, Document, Types } from 'mongoose';

/**
 * One move of a student from one track to another. Written by updateStudent
 * whenever `track` changes; past evaluations are never rewritten.
 * `carryScores` decides whether the student's evaluations from `fromTrack`
 * still count toward their own ranking in the new track.
 */
export interface ITrackTransfer extends Document {
  student: Types.ObjectId;
  fromTrack: Types.ObjectId;
  toTrack: Types.ObjectId;
  carryScores: boolean;
  /** User who made the move (admin or teacher). */
  by?: Types.ObjectId;
  byName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const trackTransferSchema = new Schema<ITrackTransfer>(
  {
    student:     { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    fromTrack:   { type: Schema.Types.ObjectId, ref: 'Track', required: true },
    toTrack:     { type: Schema.Types.ObjectId, ref: 'Track', required: true },
    carryScores: { type: Boolean, required: true },
    by:          { type: Schema.Types.ObjectId, ref: 'User' },
    byName:      { type: String },
  },
  { timestamps: true },
);

trackTransferSchema.index({ student: 1, createdAt: -1 });

export const TrackTransfer = model<ITrackTransfer>('TrackTransfer', trackTransferSchema);
