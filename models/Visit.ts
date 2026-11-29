import mongoose, { Schema, Model } from "mongoose";

export interface IDeviceDetails {
  screenWidth?: number;
  screenHeight?: number;
  pixelRatio?: number;
  orientation?: string;
  touchPoints?: number;
  memoryGb?: number;
  cpuCores?: number;
  connectionType?: string;
  effectiveType?: string;
  downlinkMbps?: number;
  rttMs?: number;
  saveData?: boolean;
  batteryLevel?: number;
  batteryCharging?: boolean;
  platform?: string;
  platformVersion?: string;
  architecture?: string;
  bitness?: string;
  model?: string;
  mobile?: boolean;
  vendor?: string;
  browserVersion?: string;
  languages?: string;
}

export interface IVisit {
  linkId: mongoose.Types.ObjectId;
  code: string;
  /** "shared" = visitor allowed location, "skipped" = clicked without sharing */
  outcome: "shared" | "skipped";
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  altitude?: number | null;
  place: string;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  address: string;
  device: string;
  browser: string;
  os: string;
  language: string;
  timezone: string;
  referrer: string;
  userAgent: string;
  deviceDetails?: IDeviceDetails;
  createdAt: Date;
}

const DeviceDetailsSchema = new Schema<IDeviceDetails>(
  {
    screenWidth: Number,
    screenHeight: Number,
    pixelRatio: Number,
    orientation: String,
    touchPoints: Number,
    memoryGb: Number,
    cpuCores: Number,
    connectionType: String,
    effectiveType: String,
    downlinkMbps: Number,
    rttMs: Number,
    saveData: Boolean,
    batteryLevel: Number,
    batteryCharging: Boolean,
    platform: String,
    platformVersion: String,
    architecture: String,
    bitness: String,
    model: String,
    mobile: Boolean,
    vendor: String,
    browserVersion: String,
    languages: String,
  },
  { _id: false }
);

const VisitSchema = new Schema<IVisit>(
  {
    linkId: {
      type: Schema.Types.ObjectId,
      ref: "ShortLink",
      required: true,
      index: true,
    },
    code: { type: String, required: true, index: true },
    outcome: { type: String, enum: ["shared", "skipped"], default: "shared" },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    accuracy: { type: Number, default: null },
    altitude: { type: Number, default: null },
    place: { type: String, default: "" },
    city: { type: String, default: "" },
    region: { type: String, default: "" },
    country: { type: String, default: "" },
    countryCode: { type: String, default: "" },
    address: { type: String, default: "", maxlength: 400 },
    device: { type: String, default: "" },
    browser: { type: String, default: "" },
    os: { type: String, default: "" },
    language: { type: String, default: "", maxlength: 20 },
    timezone: { type: String, default: "", maxlength: 60 },
    referrer: { type: String, default: "", maxlength: 200 },
    userAgent: { type: String, default: "", maxlength: 300 },
    deviceDetails: { type: DeviceDetailsSchema, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

VisitSchema.index({ linkId: 1, createdAt: -1 });

const Visit: Model<IVisit> =
  mongoose.models.Visit || mongoose.model<IVisit>("Visit", VisitSchema);

export default Visit;
