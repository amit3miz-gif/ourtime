import mongoose from "mongoose";

import type { ScheduleItem, ScheduleStore } from "./schedule.js";

type ScheduleFields = Omit<ScheduleItem, "id">;

const scheduleSchema = new mongoose.Schema<ScheduleFields>(
  {
    title: { type: String, required: true },
    date: { type: String, required: true },
    time: String,
    type: { type: String, required: true },
    assignee: { type: String, required: true },
    repeat: { type: String, required: true },
    doneDates: { type: [String], required: true },
  },
  { versionKey: false },
);

const ScheduleModel = mongoose.model("ScheduleItem", scheduleSchema);

// The rest of the app knows only "id", so MongoDB's _id stays inside this file.
function toScheduleItem(doc: ScheduleFields & { _id: mongoose.Types.ObjectId }): ScheduleItem {
  return {
    id: doc._id.toString(),
    title: doc.title,
    date: doc.date,
    time: doc.time,
    type: doc.type,
    assignee: doc.assignee,
    repeat: doc.repeat,
    doneDates: [...doc.doneDates],
  };
}

// Uses the default Mongoose connection, so call mongoose.connect() first.
export function createMongoScheduleStore(): ScheduleStore {
  return {
    async listBetween(from, to) {
      // YYYY-MM-DD strings sort in date order, so they can be compared as text.
      const docs = await ScheduleModel.find({
        date: { $lte: to },
        $or: [{ repeat: { $ne: "none" } }, { date: { $gte: from } }],
      })
        .sort({ _id: 1 })
        .lean();
      return docs.map(toScheduleItem);
    },
    async get(id) {
      // Mongoose throws on an id it cannot convert; for us it is just a missing item.
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await ScheduleModel.findById(id).lean();
      return doc && toScheduleItem(doc);
    },
    async add(input) {
      return toScheduleItem(await ScheduleModel.create({ ...input, doneDates: [] }));
    },
    async update(id, { time, ...fields }) {
      if (!mongoose.isValidObjectId(id)) return null;
      // Not a full replace, so doneDates stays. A time that was not sent is removed.
      const change = time === undefined ? { $set: fields, $unset: { time: 1 } } : { $set: { ...fields, time } };
      const doc = await ScheduleModel.findOneAndUpdate({ _id: id }, change, { returnDocument: "after" }).lean();
      return doc && toScheduleItem(doc);
    },
    async setDone(id, date, done) {
      if (!mongoose.isValidObjectId(id)) return null;
      // One atomic step, so two people marking different days do not overwrite each other.
      const change = done ? { $addToSet: { doneDates: date } } : { $pull: { doneDates: date } };
      const doc = await ScheduleModel.findOneAndUpdate({ _id: id }, change, { returnDocument: "after" }).lean();
      return doc && toScheduleItem(doc);
    },
    async remove(id) {
      if (!mongoose.isValidObjectId(id)) return false;
      const result = await ScheduleModel.deleteOne({ _id: id });
      return result.deletedCount === 1;
    },
  };
}
