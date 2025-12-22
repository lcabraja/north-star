import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation } from 'convex/react'
import { Send, Sun, Moon, Monitor, X } from 'lucide-react'
import { useState } from 'react'

import { useTheme } from '@/components/theme-provider'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { api } from '@/convex/_generated/api'

export const Route = createFileRoute('/')({ component: App })

function App() {
  const tasks = useQuery(api.tasks.list)
  const addTask = useMutation(api.tasks.add)
  const [text, setText] = useState('')
  const { theme, setTheme } = useTheme()
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null)

  const handleSubmit = async (e?: React.FormEvent, atTop = false) => {
    e?.preventDefault()
    if (!text.trim()) return
    await addTask({ text, atTop })
    setText('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault() // Prevent duplicate submission from form onSubmit
      if (e.metaKey || e.ctrlKey) {
        handleSubmit(undefined, true)
      } else {
        handleSubmit()
      }
    }
  }

  const handleTaskClick = (e: React.MouseEvent, taskId: string) => {
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault()
      setFocusedTaskId(taskId)
    }
  }

  const focusedTask = tasks?.find(t => t._id === focusedTaskId)

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-sans">
      {/* Task List (Chat Area) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="max-w-4xl mx-auto space-y-4 relative">
          {focusedTaskId ? (
            <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in duration-300">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-4 right-4 rounded-full"
                onClick={() => setFocusedTaskId(null)}
              >
                <X className="w-6 h-6" />
              </Button>
              {focusedTask && (
                <div className="w-full max-w-2xl bg-card border border-border rounded-3xl p-12 shadow-2xl">
                  <p className="text-3xl md:text-4xl font-medium leading-tight text-center">
                    {focusedTask.text}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              {tasks === undefined ? (
                <div className="flex items-center justify-center h-full text-muted-foreground py-20">
                  Loading tasks...
                </div>
              ) : tasks.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground py-20">
                  No tasks yet. Start by typing below!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task._id}
                    className="w-full"
                    onClick={(e) => handleTaskClick(e, task._id)}
                  >
                    <div className="group bg-card hover:bg-accent/50 transition-all rounded-2xl p-4 shadow-sm border border-border cursor-pointer select-none">
                      <p className="text-sm md:text-base leading-relaxed">
                        {task.text}
                      </p>
                      <div className="flex items-center justify-between mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(task._creationTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span className="text-[10px] text-muted-foreground italic">
                          Cmd + Click to focus
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>

      {/* Input Area (Hidden in focus mode) */}
      {!focusedTaskId && (
        <div className="p-4 border-t border-border bg-card/50 backdrop-blur-md">
          <form
            onSubmit={(e) => {
              handleSubmit(e)
            }}
            className="max-w-4xl mx-auto flex gap-2"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a new task..."
              className="flex-1 bg-muted border border-input rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all placeholder:text-muted-foreground"
            />

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full shrink-0"
                >
                  {theme === "light" && <Sun className="w-4 h-4 text-orange-500" />}
                  {theme === "dark" && <Moon className="w-4 h-4 text-blue-400" />}
                  {theme === "system" && <Monitor className="w-4 h-4 text-slate-400" />}
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-40 p-2" align="end">
                <div className="flex flex-col gap-1">
                  <Button
                    variant={theme === "light" ? "secondary" : "ghost"}
                    size="sm"
                    className="justify-start gap-2"
                    onClick={() => setTheme("light")}
                  >
                    <Sun className="w-4 h-4" /> Light
                  </Button>
                  <Button
                    variant={theme === "dark" ? "secondary" : "ghost"}
                    size="sm"
                    className="justify-start gap-2"
                    onClick={() => setTheme("dark")}
                  >
                    <Moon className="w-4 h-4" /> Dark
                  </Button>
                  <Button
                    variant={theme === "system" ? "secondary" : "ghost"}
                    size="sm"
                    className="justify-start gap-2"
                    onClick={() => setTheme("system")}
                  >
                    <Monitor className="w-4 h-4" /> System
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            <Button
              type="submit"
              size="icon"
              className="rounded-full bg-cyan-600 hover:bg-cyan-700 text-white shadow-lg shadow-cyan-900/20 shrink-0"
              disabled={!text.trim()}
            >
              <Send className="w-4 h-4" />
              <span className="sr-only">Add Task</span>
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
