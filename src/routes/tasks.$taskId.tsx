import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery, useMutation } from 'convex/react'
import { ChevronLeft, Calendar, Clock, ArrowLeft, Eye, Edit3, Save, X as CloseIcon, Copy, Check } from 'lucide-react'
import { useState, useEffect } from 'react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { Button } from '@/components/ui/button'
import { TaskMarkdown } from '@/components/task-markdown'
import { cn } from '@/lib/utils'

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [
    h > 0 ? h.toString().padStart(2, '0') : null,
    m.toString().padStart(2, '0'),
    s.toString().padStart(2, '0')
  ].filter(Boolean).join(':')
}

export const Route = createFileRoute('/tasks/$taskId')({
  component: TaskDetail,
})

function TaskDetail() {
  const { taskId } = Route.useParams()
  const task = useQuery(api.tasks.get, { id: taskId as Id<'tasks'> })
  const updateTask = useMutation(api.tasks.update)
  const startSession = useMutation(api.tasks.startSession)
  const updateSession = useMutation(api.tasks.updateSession)
  const stopSession = useMutation(api.tasks.stopSession)
  
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState('')
  const [sessionSeconds, setSessionSeconds] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)

  useEffect(() => {
    let activeSessionId: string | null = null;
    
    const initSession = async () => {
      const id = await startSession({ id: taskId as Id<'tasks'> })
      if (id) {
        setSessionId(id)
        activeSessionId = id
      }
    }
    
    initSession()

    const interval = setInterval(() => {
      setSessionSeconds(s => {
        const nextSeconds = s + 1
        if (activeSessionId) {
          updateSession({ 
            id: taskId as Id<'tasks'>, 
            sessionId: activeSessionId, 
            time_elapsed: nextSeconds 
          })
        }
        return nextSeconds
      })
    }, 1000)

    return () => {
      clearInterval(interval)
      if (activeSessionId) {
        stopSession({ id: taskId as Id<'tasks'>, sessionId: activeSessionId })
      }
    }
  }, [taskId, startSession, updateSession, stopSession])

  useEffect(() => {
    if (task) {
      setEditText(task.text)
    }
  }, [task])

  if (task === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-muted-foreground text-lg">Loading task...</div>
      </div>
    )
  }

  if (task === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <h1 className="text-2xl font-semibold mb-4">Task not found</h1>
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to tasks
          </Link>
        </Button>
      </div>
    )
  }

  const lineCount = task.text.trim().split('\n').length
  const isShortTask = lineCount === 1

  const handleSave = async () => {
    await updateTask({ id: taskId as Id<'tasks'>, text: editText })
    setIsEditing(false)
  }

  const totalTimeSpent = (task.sessions?.reduce((acc, s) => {
    if (s.id === sessionId) return acc
    return acc + s.time_elapsed
  }, 0) ?? 0) + sessionSeconds

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Header / Breadcrumbs */}
      <header className="sticky top-0 z-30 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-[1012px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link 
              to="/" 
              className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 group"
            >
              <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              Tasks
            </Link>
            <span className="text-muted-foreground/30">/</span>
            <span className="truncate max-w-[200px] sm:max-w-xs">{task.text.split('\n')[0]}</span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex bg-muted/50 rounded-lg p-1 border border-border">
              <Button 
                variant={!isEditing ? "secondary" : "ghost"} 
                size="sm" 
                className="h-7 px-3 text-xs gap-1.5"
                onClick={() => setIsEditing(false)}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </Button>
              <Button 
                variant={isEditing ? "secondary" : "ghost"} 
                size="sm" 
                className="h-7 px-3 text-xs gap-1.5"
                onClick={() => setIsEditing(true)}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1012px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <article className="bg-card border border-border rounded-xl shadow-sm overflow-hidden min-h-[70vh] flex flex-col">
          {/* GitHub Style Content Header */}
          <div className="bg-muted/30 border-b border-border px-8 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground/50" />
                <span>{new Date(task._creationTime).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground/50" />
                <span>{new Date(task._creationTime).toLocaleTimeString(undefined, { timeStyle: 'short' })}</span>
              </div>
            </div>
            <div className="text-[10px] font-mono text-muted-foreground/40 select-none uppercase tracking-widest">
              ID: {task._id.slice(0, 8)}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {isEditing ? (
              <div className="flex-1 flex flex-col p-4 bg-muted/5">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="flex-1 w-full bg-transparent border-none focus:ring-0 p-4 md:p-8 text-xl font-mono leading-relaxed resize-none focus:outline-none scrollbar-thin scrollbar-thumb-border"
                  placeholder="Write your task content here..."
                  autoFocus
                />
                <div className="p-4 border-t border-border flex justify-end gap-3 bg-card/50">
                  <Button variant="ghost" size="sm" onClick={() => {
                    setIsEditing(false)
                    setEditText(task.text)
                  }}>
                    <CloseIcon className="w-4 h-4 mr-1.5" />
                    Cancel
                  </Button>
                  <Button size="sm" className="bg-cyan-600 hover:bg-cyan-700 text-white" onClick={handleSave}>
                    <Save className="w-4 h-4 mr-1.5" />
                    Save Changes
                  </Button>
                </div>
              </div>
            ) : (
              <div className={cn(
                "p-8 md:p-12 lg:p-16 flex-1 flex flex-col",
                isShortTask && "justify-center items-center text-center"
              )}>
                <TaskMarkdown
                  text={task.text}
                  className={cn(
                    "max-w-none prose prose-slate dark:prose-invert prose-p:my-2 prose-headings:mb-4 prose-headings:mt-6 prose-pre:bg-transparent prose-pre:p-0",
                    "text-xl prose-xl",
                    isShortTask && "font-semibold tracking-tight leading-[1.1] prose-h1:text-inherit prose-p:text-inherit"
                  )}
                />
              </div>
            )}
          </div>

          {/* Footer Metadata */}
          <div className="border-t border-border px-8 py-5 bg-muted/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                  LC
                </div>
                <div>
                  <p className="text-xs font-semibold">lc-todo</p>
                  <p className="text-[10px] text-muted-foreground/60 leading-none">
                    Last updated {new Date().toLocaleTimeString(undefined, { timeStyle: 'short' })}
                  </p>
                </div>
              </div>

              <div className="flex-1 flex items-center justify-center gap-8 px-4 py-2 bg-muted/20 rounded-xl border border-border/50">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Session</span>
                  <span className="text-sm font-mono font-medium tabular-nums">{formatTime(sessionSeconds)}</span>
                </div>
                <div className="w-px h-8 bg-border/50" />
                <div className="flex flex-col items-center">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Total Time</span>
                  <span className="text-sm font-mono font-medium tabular-nums">{formatTime(totalTimeSpent)}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <div className={cn(
                  "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mr-2",
                  task.isCompleted 
                    ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                    : "bg-cyan-500/10 text-cyan-500 border border-cyan-500/20"
                )}>
                  {task.isCompleted ? "Completed" : "Active"}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full">
                  <span className="sr-only">Settings</span>
                  <div className="w-1 h-1 bg-current rounded-full shadow-[0_4px_0,0_-4px_0]" />
                </Button>
              </div>
            </div>
          </div>
        </article>
      </main>
    </div>
  )
}
