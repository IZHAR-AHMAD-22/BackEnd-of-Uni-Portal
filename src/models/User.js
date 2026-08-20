import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema(
  { jti: { type: String, required: true }, expiresAt: { type: Date, required: true }, userAgent: String },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["student", "teacher", "admin"], required: true },
    isVerified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "inactive", "suspended", "pending_verification"],
      default: "pending_verification",
    },
    refreshTokens: { type: [refreshTokenSchema], default: [] },
    verification: {
      token: String,
      expiresAt: Date,
    },
    passwordReset: {
      token: String,
      expiresAt: Date,
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    isVerified: this.isVerified,
    status: this.status,
  };
};

export const User = mongoose.model("User", userSchema);
