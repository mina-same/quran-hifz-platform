import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'admin' | 'teacher' | 'student' | 'parent' | 'supervisor';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  profileId?: Schema.Types.ObjectId;  // ref to Student / Teacher doc
  /** Fixed at creation by the admin; only set for role === 'supervisor'. A
   *  supervisor's view of the platform is permanently restricted to masajid
   *  of this gender — never editable by the supervisor themselves. */
  supervisorGender?: 'male' | 'female';
  isActive: boolean;
  mustChangePassword: boolean;
  pushToken?: string; // Expo push token for the mobile app, registered post-login
  /** Set when deleted from the UI: the record is kept and listed in the admin draft center. */
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:  { type: String, required: true, minlength: 6, select: false },
    role:      { type: String, enum: ['admin', 'teacher', 'student', 'parent', 'supervisor'], required: true },
    profileId: { type: Schema.Types.ObjectId, refPath: 'roleModel' },
    supervisorGender: { type: String, enum: ['male', 'female'] },
    isActive:  { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    pushToken: { type: String },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

userSchema.index({ profileId: 1 }); // student/teacher profile → user account

export const User = model<IUser>('User', userSchema);
