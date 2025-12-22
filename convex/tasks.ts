import { v } from "convex/values";

import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("tasks")
      .withIndex("by_position")
      .filter((q) => q.eq(q.field("completedAt"), undefined))
      .collect();
  },
});

export const complete = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { 
      completedAt: Date.now(),
      isCompleted: true 
    });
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

export const startSession = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) return null;
    
    const sessionId = Math.random().toString(36).substring(2, 15);
    const newSession = {
      id: sessionId,
      started_at: Date.now(),
      time_elapsed: 0,
    };
    
    const sessions = task.sessions ?? [];
    await ctx.db.patch(args.id, {
      sessions: [...sessions, newSession],
    });
    
    return sessionId;
  },
});

export const updateSession = mutation({
  args: {
    id: v.id("tasks"),
    sessionId: v.string(),
    time_elapsed: v.number(),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task || !task.sessions) return;
    
    const sessions = task.sessions.map((s) => 
      s.id === args.sessionId 
        ? { ...s, time_elapsed: args.time_elapsed }
        : s
    );
    
    await ctx.db.patch(args.id, { sessions });
  },
});

export const stopSession = mutation({
  args: {
    id: v.id("tasks"),
    sessionId: v.string(),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task || !task.sessions) return;
    
    const sessions = task.sessions.map((s) => 
      s.id === args.sessionId 
        ? { ...s, stopped_at: Date.now() }
        : s
    );
    
    await ctx.db.patch(args.id, { sessions });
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
