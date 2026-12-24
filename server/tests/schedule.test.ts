import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryRecipeStore } from "../src/recipes.js";
import { createMemoryScheduleStore } from "../src/schedule.js";
import { createMemoryShoppingStore } from "../src/shopping.js";

// 2026-12-20 is a Sunday, so this week ends on Saturday 2026-12-26.
const WEEK = "2026-12-20";
const NEXT_WEEK = "2026-12-27";

const task = { title: "כביסה", date: "2026-12-22", type: "task", assignee: "both", repeat: "none" };

describe("schedule API", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp({
      recipes: createMemoryRecipeStore(),
      schedule: createMemoryScheduleStore(),
      shopping: createMemoryShoppingStore(),
    });
  });

  async function add(fields: object = {}): Promise<string> {
    const res = await request(app)
      .post("/api/schedule")
      .send({ ...task, ...fields });
    expect(res.status).toBe(201);
    return res.body.id;
  }

  async function week(weekStart: string) {
    const res = await request(app).get("/api/schedule").query({ weekStart });
    expect(res.status).toBe(200);
    return res.body as { id: string; title: string; date: string; done: boolean }[];
  }

  const dates = async (weekStart: string) => (await week(weekStart)).map((item) => item.date);

  const markDone = (id: string, date: string, done = true) =>
    request(app).put(`/api/schedule/${id}/done`).send({ date, done });

  it("adds an item and lists it only in its own week", async () => {
    const id = await add({ title: " רופא ", time: "09:30", type: "event", assignee: "me" });
    expect(await week(WEEK)).toEqual([
      {
        id,
        title: "רופא",
        date: "2026-12-22",
        startDate: "2026-12-22",
        time: "09:30",
        type: "event",
        assignee: "me",
        repeat: "none",
        done: false,
      },
    ]);
    expect(await week(NEXT_WEEK)).toEqual([]);
    expect(await week("2026-12-13")).toEqual([]);
  });

  it("includes both Sunday and Saturday", async () => {
    await add({ date: "2026-12-19" });
    await add({ date: "2026-12-20" });
    await add({ date: "2026-12-26" });
    await add({ date: "2026-12-27" });
    expect(await dates(WEEK)).toEqual(["2026-12-20", "2026-12-26"]);
  });

  it("expands a daily item from its first day, across the new year", async () => {
    await add({ date: "2026-12-24", repeat: "daily" });
    expect(await dates("2026-12-13")).toEqual([]);
    expect(await dates(WEEK)).toEqual(["2026-12-24", "2026-12-25", "2026-12-26"]);
    expect(await dates(NEXT_WEEK)).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  it("expands a weekly item to the same weekday", async () => {
    await add({ repeat: "weekly" });
    expect(await dates("2026-12-13")).toEqual([]);
    expect(await dates(WEEK)).toEqual(["2026-12-22"]);
    // After the clock changes in March the weekday must not move.
    expect(await dates("2027-03-28")).toEqual(["2027-03-30"]);
  });

  it("sorts by day and then by time, with untimed items first", async () => {
    await add({ title: "d", date: "2026-12-23" });
    await add({ title: "c", time: "18:00" });
    await add({ title: "b", time: "08:00" });
    await add({ title: "a" });
    expect((await week(WEEK)).map((item) => item.title)).toEqual(["a", "b", "c", "d"]);
  });

  it("saves done per date for a repeating task", async () => {
    const id = await add({ repeat: "daily" });
    const marked = await markDone(id, "2026-12-23");
    expect(marked.status).toBe(200);
    expect(marked.body).toMatchObject({ id, date: "2026-12-23", startDate: "2026-12-22", done: true });

    const doneDates = async () => (await week(WEEK)).filter((item) => item.done).map((item) => item.date);
    expect(await doneDates()).toEqual(["2026-12-23"]);
    expect((await week(NEXT_WEEK)).some((item) => item.done)).toBe(false);

    await markDone(id, "2026-12-24");
    await markDone(id, "2026-12-23", false);
    expect(await doneDates()).toEqual(["2026-12-24"]);
  });

  it("marks a one-time task as done", async () => {
    const id = await add();
    expect((await markDone(id, "2026-12-22")).status).toBe(200);
    expect((await week(WEEK))[0].done).toBe(true);
  });

  it("refuses to mark an event, or a day on which the task does not occur", async () => {
    const event = await add({ type: "event" });
    expect((await markDone(event, "2026-12-22")).status).toBe(400);

    const weekly = await add({ repeat: "weekly" });
    expect((await markDone(weekly, "2026-12-23")).status).toBe(400);
    expect((await markDone(weekly, "2026-12-15")).status).toBe(400);
  });

  it.each([{ date: "2026-12-22" }, { date: "2026-12-22", done: "yes" }, { date: "22/12/2026", done: true }])(
    "refuses an invalid done request %j",
    async (body) => {
      const id = await add();
      const res = await request(app).put(`/api/schedule/${id}/done`).send(body);
      expect(res.status).toBe(400);
    },
  );

  it("updates the whole series and keeps the done dates", async () => {
    const id = await add({ time: "08:00", repeat: "daily" });
    await markDone(id, "2026-12-23");

    const res = await request(app)
      .put(`/api/schedule/${id}`)
      .send({ ...task, title: "כלים", repeat: "daily" });
    expect(res.status).toBe(200);
    // The time was not sent, so it is gone.
    expect(res.body).not.toHaveProperty("time");

    const items = await week(WEEK);
    expect(items).toHaveLength(5);
    expect(items.every((item) => item.title === "כלים")).toBe(true);
    expect(items.filter((item) => item.done).map((item) => item.date)).toEqual(["2026-12-23"]);
  });

  it("deletes the whole series and nothing else", async () => {
    const id = await add({ repeat: "daily" });
    const other = await add();
    expect((await request(app).delete(`/api/schedule/${id}`)).status).toBe(204);
    expect((await week(WEEK)).map((item) => item.id)).toEqual([other]);
  });

  it("returns 404 for a missing item", async () => {
    expect((await request(app).put("/api/schedule/99").send(task)).status).toBe(404);
    expect((await markDone("99", "2026-12-22")).status).toBe(404);
    expect((await request(app).delete("/api/schedule/99")).status).toBe(404);
  });

  it.each([
    ["title", " "],
    ["title", undefined],
    ["date", undefined],
    ["date", "22-12-2026"],
    ["date", "2026-02-30"],
    ["date", "2026-13-01"],
    ["time", "24:00"],
    ["time", "9:30"],
    ["time", null],
    ["type", "meeting"],
    ["assignee", undefined],
    ["repeat", "monthly"],
    ["done", true],
  ])("refuses %s = %j in POST and PUT", async (field, value) => {
    const id = await add();
    const body = { ...task, [field]: value };
    for (const res of [
      await request(app).post("/api/schedule").send(body),
      await request(app).put(`/api/schedule/${id}`).send(body),
    ]) {
      expect(res.status).toBe(400);
      expect(res.body.error).toContain(field);
    }
    expect(await week(WEEK)).toHaveLength(1);
  });

  it.each(["", "?weekStart=2026-12-21", "?weekStart=2026-02-30", "?weekStart=hello"])(
    "refuses the week query '%s'",
    async (query) => {
      const res = await request(app).get(`/api/schedule${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("weekStart");
    },
  );
});
