import { v } from "convex/values";

import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("tasks").withIndex("by_position").collect();
  },
});

export const add = mutation({
  args: {
    text: v.string(),
    atTop: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const tasks = await ctx.db.query("tasks").withIndex("by_position").collect();
    
    let position = 0;
    if (tasks.length > 0) {
      if (args.atTop) {
        position = (tasks[0].position ?? 0) - 1;
      } else {
        position = (tasks[tasks.length - 1].position ?? 0) + 1;
      }
    }

    await ctx.db.insert("tasks", {
      text: args.text,
      isCompleted: false,
      position: position,
    });
  },
});
