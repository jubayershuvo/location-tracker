import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  googleId?: string;
  avatar?: string;
  /** Personal code that prefixes every link: /[uniqueCode]/[slug] */
  uniqueCode?: string;
  /**
   * Kept (and filled with uniqueCode) only because older databases already
   * have a unique index on it. Not used anywhere else.
   */
  username?: string;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, default: "", trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: "" },
    uniqueCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    username: { type: String, trim: true, lowercase: true },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
