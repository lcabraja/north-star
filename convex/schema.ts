import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  projects: defineTable({
    name: v.string(),
    color: v.optional(v.string()),
    isCompleted: v.optional(v.boolean()),
    lastEdited: v.optional(v.number()),
  }),
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    position: v.optional(v.number()),
    projectId: v.optional(v.id("projects")),
    lastEdited: v.optional(v.number()),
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
  })
    .index("by_position", ["position"])
    .index("by_project", ["projectId"]),
});

