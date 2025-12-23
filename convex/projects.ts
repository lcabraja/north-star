import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { includeCompleted: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    let query = ctx.db.query("projects");
    if (!args.includeCompleted) {
      return await query
        .filter((q) => q.or(
          q.eq(q.field("isCompleted"), false),
          q.eq(q.field("isCompleted"), undefined)
        ))
        .collect();
    }
    return await query.collect();
  },
});

export const create = mutation({
  args: { name: v.string(), color: v.optional(v.string()) },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      name: args.name,
      color: args.color,
      isCompleted: false,
      lastEdited: Date.now(),
    });
  },
});

export const complete = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { isCompleted: true, lastEdited: Date.now() });
  },
});

export const remove = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    // Also remove or unassign tasks? User didn't specify, but usually delete project means delete tasks.
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();
    
    for (const task of tasks) {
      await ctx.db.delete(task._id);
    }
    
    await ctx.db.delete(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id("projects"),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

