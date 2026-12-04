import mongoose from "mongoose";

const timelineStepSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    time: { type: String, required: true },
    note: { type: String, default: "" },
    state: {
      type: String,
      enum: ["done", "current", "upcoming"],
      default: "upcoming",
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assignedOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
    landmark: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    status: {
      type: String,
      enum: ["Submitted", "Assigned", "In progress", "Completed"],
      default: "Submitted",
    },
    timeline: {
      type: [timelineStepSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Report = mongoose.models.Report || mongoose.model("Report", reportSchema);

export default Report;

