import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    position: v.optional(v.number()),
    sessions: v.optional(
      v.array(
        v.object({
          id: v.string(),
          started_at: v.number(),
          stopped_at: v.optional(v.number()),
          time_elapsed: v.number(),
        })
      )
    ),
    totalTimeSpent: v.optional(v.number()),
    completedAt: v.optional(v.number()),
  }).index("by_position", ["position"]),
});

