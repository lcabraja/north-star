import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";

const COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6"];

const SAMPLE_MARKDOWN = [
  "## Project Plan\n- Phase 1: Research\n- Phase 2: Design\n- Phase 3: Implementation",
  "### Bug List\n1. Fixed navbar on mobile\n2. Added dark mode support\n3. Improved performance by 20%",
  "**Note**: This task is critical for the next release. Make sure to follow the guidelines.",
  "Check out [this link](https://example.com) for more information on how to implement the feature.",
  "```typescript\nconst x = 1;\nconsole.log(x);\n```\nThis is a code block in markdown.",
];

const ONE_LINE_TASKS = [
  "Buy groceries",
  "Call the dentist",
  "Finish the report",
  "Read a book",
  "Go for a run",
  "Clean the house",
  "Update the software",
  "Reply to emails",
  "Plan the weekend trip",
  "Attend the meeting",
  "Pick up the laundry",
  "Check the mail",
  "Water the plants",
  "Cook dinner",
  "Watch a movie",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getRandomTimestampWithinLastDays(days: number) {
  const now = Date.now();
  const offset = Math.floor(Math.random() * days * MS_PER_DAY);
  return now - offset;
}

function getRandomSessionTimes(referenceTime: number) {
  const sessions = [];
  const numSessions = Math.floor(Math.random() * 3) + 1; // 1-3 sessions per task
  let totalTime = 0;
  
  // Sessions occur within a 4-hour window ending at referenceTime
  const windowStart = referenceTime - (4 * 60 * 60 * 1000);
  
  for (let i = 0; i < numSessions; i++) {
    const startedAt = windowStart + Math.floor(Math.random() * 3 * 60 * 60 * 1000);
    const timeElapsed = Math.floor(Math.random() * 3600000); // Up to 1 hour
    totalTime += timeElapsed;
    sessions.push({
      id: Math.random().toString(36).substring(2, 15),
      started_at: startedAt,
      stopped_at: startedAt + timeElapsed,
      time_elapsed: timeElapsed,
    });
  }
  
  return { sessions, totalTime };
}

export const clearAndSeed = mutation({
  args: {},
  handler: async (ctx) => {
    // 1. Clear existing data
    const allProjects = await ctx.db.query("projects").collect();
    for (const project of allProjects) {
      await ctx.db.delete(project._id);
    }
    const allTasks = await ctx.db.query("tasks").collect();
    for (const task of allTasks) {
      await ctx.db.delete(task._id);
    }

    // 2. Seed 5 projects
    const projectNames = [
      "Website Redesign",
      "Mobile App Development",
      "Marketing Campaign",
      "Empty Project",
      "Personal Goals",
    ];

    const projectIds: Id<"projects">[] = [];
    for (let i = 0; i < 5; i++) {
      const isCompleted = i === 0; // First project is complete
      const lastEdited = getRandomTimestampWithinLastDays(3);
      const id = await ctx.db.insert("projects", {
        name: projectNames[i],
        color: COLORS[i % COLORS.length],
        isCompleted: isCompleted,
        lastEdited: lastEdited,
      });
      projectIds.push(id);
    }

    // 3. Seed tasks
    let position = 0;

    // Project 0: Complete Project (All tasks complete across last 7 days)
    for (let i = 0; i < 5; i++) {
      const completedAt = getRandomTimestampWithinLastDays(7);
      const { sessions, totalTime } = getRandomSessionTimes(completedAt);
      await ctx.db.insert("tasks", {
        text: ONE_LINE_TASKS[i % ONE_LINE_TASKS.length],
        isCompleted: true,
        completedAt,
        projectId: projectIds[0],
        sessions,
        totalTimeSpent: totalTime,
        position: position++,
        lastEdited: completedAt,
      });
    }

    // Project 1: Partial Project (Some complete, some incomplete, spread over 5 days)
    for (let i = 0; i < 8; i++) {
      const isCompleted = i < 3;
      const refTime = getRandomTimestampWithinLastDays(5);
      const { sessions, totalTime } = isCompleted || Math.random() > 0.5 ? getRandomSessionTimes(refTime) : { sessions: [], totalTime: 0 };
      
      const isMarkdown = i === 4 || i === 7;
      const text = isMarkdown ? SAMPLE_MARKDOWN[i % SAMPLE_MARKDOWN.length] : ONE_LINE_TASKS[(i + 5) % ONE_LINE_TASKS.length];

      await ctx.db.insert("tasks", {
        text,
        isCompleted,
        completedAt: isCompleted ? refTime : undefined,
        projectId: projectIds[1],
        sessions: sessions.length > 0 ? sessions : undefined,
        totalTimeSpent: totalTime > 0 ? totalTime : undefined,
        position: position++,
        lastEdited: refTime,
      });
    }

    // Project 2: Marketing Campaign (Active, mostly incomplete, activity in last 2 days)
    for (let i = 0; i < 10; i++) {
      const isCompleted = i === 0; 
      const refTime = getRandomTimestampWithinLastDays(2);
      
      // One task with no sessions but complete
      const hasSessions = i !== 0; 
      const { sessions, totalTime } = hasSessions ? getRandomSessionTimes(refTime) : { sessions: [], totalTime: 0 };
      
      const isMarkdown = i === 2;
      const text = isMarkdown ? SAMPLE_MARKDOWN[2] : ONE_LINE_TASKS[(i + 13) % ONE_LINE_TASKS.length];

      await ctx.db.insert("tasks", {
        text,
        isCompleted,
        completedAt: isCompleted ? refTime : undefined,
        projectId: projectIds[2],
        sessions: sessions.length > 0 ? sessions : undefined,
        totalTimeSpent: totalTime > 0 ? totalTime : undefined,
        position: position++,
        lastEdited: refTime,
      });
    }

    // Project 3: Empty Project (No tasks)
    // No tasks added here

    // Project 4: Personal Goals (Mostly incomplete, spread over 10 days)
    for (let i = 0; i < 6; i++) {
      const isCompleted = false;
      const refTime = getRandomTimestampWithinLastDays(10);
      const { sessions, totalTime } = Math.random() > 0.3 ? getRandomSessionTimes(refTime) : { sessions: [], totalTime: 0 };

      await ctx.db.insert("tasks", {
        text: ONE_LINE_TASKS[(i + 20) % ONE_LINE_TASKS.length] || `Goal ${i+1}`,
        isCompleted,
        projectId: projectIds[4],
        sessions: sessions.length > 0 ? sessions : undefined,
        totalTimeSpent: totalTime > 0 ? totalTime : undefined,
        position: position++,
        lastEdited: refTime,
      });
    }

    // Global tasks (no project, very recent)
    for (let i = 0; i < 4; i++) {
      const isCompleted = i === 3;
      const refTime = getRandomTimestampWithinLastDays(1);
      const { sessions, totalTime } = getRandomSessionTimes(refTime);
      await ctx.db.insert("tasks", {
        text: ONE_LINE_TASKS[(i + 25) % ONE_LINE_TASKS.length] || `Inbox Task ${i+1}`,
        isCompleted,
        completedAt: isCompleted ? refTime : undefined,
        position: position++,
        sessions,
        totalTimeSpent: totalTime,
        lastEdited: refTime,
      });
    }

    return "Database seeded successfully!";
  },
});
