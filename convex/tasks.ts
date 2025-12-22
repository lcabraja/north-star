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

export const get = query({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id("tasks"),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { text: args.text });
  },
});

export const reorder = mutation({
  args: {
    id: v.id("tasks"),
    newPosition: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { position: args.newPosition });
  },
});

export const remove = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
