import { v } from "convex/values";

import { mutation, query } from "./_generated/server";

export const list = query({
  args: { projectId: v.optional(v.id("projects")) },
  handler: async (ctx, args) => {
    if (args.projectId) {
      return await ctx.db
        .query("tasks")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .filter((q) => q.eq(q.field("completedAt"), undefined))
        .collect();
    }
    
    // "All Tasks" view: Sort by lastEdited (descending)
    const tasks = await ctx.db
      .query("tasks")
      .filter((q) => q.eq(q.field("completedAt"), undefined))
      .collect();
    
    return tasks.sort((a, b) => (b.lastEdited ?? b._creationTime) - (a.lastEdited ?? a._creationTime));
  },
});

export const getProjectStats = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    
    return {
      totalTimeSpent: tasks.reduce((acc, t) => acc + (t.totalTimeSpent ?? 0), 0),
      taskCount: tasks.length,
      completedCount: tasks.filter(t => t.completedAt !== undefined).length
    };
  }
});

export const listCompleted = query({
  args: { projectId: v.optional(v.id("projects")) },
  handler: async (ctx, args) => {
    let query = ctx.db.query("tasks");
    
    if (args.projectId) {
      return await query
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .filter((q) => q.neq(q.field("completedAt"), undefined))
        .collect();
    }
    
    return await query
      .filter((q) => q.neq(q.field("completedAt"), undefined))
      .collect();
  },
});

export const complete = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) return;

    let totalTimeSpent = task.totalTimeSpent ?? 0;
    if (task.sessions) {
      totalTimeSpent = task.sessions.reduce((acc, s) => acc + s.time_elapsed, 0);
    }

    const now = Date.now();
    await ctx.db.patch(args.id, { 
      completedAt: now,
      isCompleted: true,
      totalTimeSpent: totalTimeSpent,
      lastEdited: now
    });

    if (task.projectId) {
      await ctx.db.patch(task.projectId, { lastEdited: now });
    }
  },
});

export const add = mutation({
  args: {
    text: v.string(),
    atTop: v.optional(v.boolean()),
    projectId: v.optional(v.id("projects")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const tasks = args.projectId 
      ? await ctx.db.query("tasks").withIndex("by_project", (q) => q.eq("projectId", args.projectId)).collect()
      : await ctx.db.query("tasks").filter(q => q.eq(q.field("projectId"), undefined)).collect();
    
    let position = 0;
    if (tasks.length > 0) {
      const sortedTasks = [...tasks].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      if (args.atTop) {
        position = (sortedTasks[0].position ?? 0) - 1;
      } else {
        position = (sortedTasks[sortedTasks.length - 1].position ?? 0) + 1;
      }
    }

    await ctx.db.insert("tasks", {
      text: args.text,
      isCompleted: false,
      position: position,
      projectId: args.projectId,
      lastEdited: now,
    });

    if (args.projectId) {
      await ctx.db.patch(args.projectId, { lastEdited: now });
    }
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
    const now = Date.now();
    await ctx.db.patch(args.id, { text: args.text, lastEdited: now });
    const task = await ctx.db.get(args.id);
    if (task?.projectId) {
      await ctx.db.patch(task.projectId, { lastEdited: now });
    }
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
    const now = Date.now();
    await ctx.db.patch(args.id, { position: args.newPosition, lastEdited: now });
    const task = await ctx.db.get(args.id);
    if (task?.projectId) {
      await ctx.db.patch(task.projectId, { lastEdited: now });
    }
  },
});

export const remove = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});
