import { Schema, model, models, type Document, type Model } from "mongoose";

export interface IRateLimitBucket extends Document {
  key: string;
  count: number;
  expiresAt: Date;
}

const rateLimitBucketSchema = new Schema<IRateLimitBucket>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    count: {
      type: Number,
      required: true,
      default: 1,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    versionKey: false,
  }
);

export const RateLimitBucket: Model<IRateLimitBucket> =
  (models.RateLimitBucket as Model<IRateLimitBucket>) ||
  model<IRateLimitBucket>("RateLimitBucket", rateLimitBucketSchema);
