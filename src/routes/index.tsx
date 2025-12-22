import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation } from 'convex/react'
import { Send, Sun, Moon, Monitor, Pin, GripVertical } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'

import { useTheme } from '@/components/theme-provider'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'

export const Route = createFileRoute('/')({ component: App })

// ============================================================================
// TaskCard - Pure presentational component for a task
// ============================================================================
function TaskCard({
  task,
  isPinned = false,
  isDragging = false,
  isOverlay = false,
  onTaskClick,
}: {
  task: { _id: string; text: string; _creationTime: number }
  isPinned?: boolean
  isDragging?: boolean
  isOverlay?: boolean
  onTaskClick?: (e: React.MouseEvent, taskId: string) => void
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4 border cursor-pointer select-none relative",
        // Base transitions for color changes
        "transition-[background-color,border-color,box-shadow,color] duration-500 ease-out",
        // Pinned styling
        isPinned
          ? "bg-rose-500 text-white border-rose-600 shadow-lg shadow-rose-500/20"
          : "bg-card hover:bg-accent/50 border-border shadow-sm",
        // Overlay styling (the ghost that follows the cursor)
        isOverlay && "shadow-2xl ring-2 ring-primary/30 scale-[1.02]",
        // When being dragged, hide the original
        isDragging && "opacity-0",
      )}
      onClick={(e) => onTaskClick?.(e, task._id)}
    >
      <p className={cn(
        "text-sm md:text-base leading-relaxed break-words line-clamp-3",
        isPinned && "font-semibold"
      )}>
        {task.text}
      </p>
      <div className="flex items-center justify-between mt-2">
        <span className={cn(
          "text-[10px] transition-colors duration-500",
          isPinned ? "text-rose-100" : "text-muted-foreground"
        )}>
          {new Date(task._creationTime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        <div className="flex items-center gap-2">
          <Pin className={cn(
            "w-3 h-3 fill-current transition-opacity duration-500",
            isPinned ? "opacity-100 text-rose-100" : "opacity-0"
          )} />
          <span className={cn(
            "text-[10px] italic transition-opacity duration-300",
            isPinned ? "text-rose-100" : "text-muted-foreground opacity-0 group-hover:opacity-100"
          )}>
            {isPinned ? "Pinned Task" : "Cmd + Click to focus"}
          </span>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// SortableTaskItem - Wraps TaskCard with drag handle and sortable behavior
// ============================================================================
function SortableTaskItem({
  task,
  isPinned,
  onTaskClick,
}: {
  task: { _id: string; text: string; _creationTime: number }
  isPinned: boolean
  onTaskClick: (e: React.MouseEvent, taskId: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id })

  // Only apply Y translation, let the list handle X positioning
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative"
    >
      {/* Drag Handle - positioned outside the card */}
      <button
        {...attributes}
        {...listeners}
        className={cn(
          "absolute -left-10 top-1/2 -translate-y-1/2 p-2 rounded-md",
          "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
          "cursor-grab active:cursor-grabbing",
          "hover:bg-accent/50",
          isPinned ? "text-rose-400 hover:text-rose-500" : "text-muted-foreground hover:text-foreground"
        )}
        aria-label="Drag to reorder"
      >
        <GripVertical className="w-5 h-5" />
      </button>

      {/* The actual card */}
      <TaskCard
        task={task}
        isPinned={isPinned}
        isDragging={isDragging}
        onTaskClick={onTaskClick}
      />
    </div>
  )
}

// ============================================================================
// PinnedTaskWrapper - Handles sticky positioning for the top task
// ============================================================================
function PinnedTaskWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-50 pt-4 pb-4 bg-background -mt-4">
      {/* Curtain above to hide scrolling content */}
      <div className="absolute -top-[100vh] left-0 right-0 h-[100vh] bg-background pointer-events-none" />
      {/* Fade gradient below the pinned task */}
      <div className="absolute top-full left-0 right-0 h-8 bg-gradient-to-b from-background to-transparent pointer-events-none" />
      {children}
    </div>
  )
}

// ============================================================================
// TaskList - The main sortable list component
// ============================================================================
function TaskList({
  tasks,
  onTaskClick,
}: {
  tasks: Array<{ _id: string; text: string; _creationTime: number; position?: number }>
  onTaskClick: (e: React.MouseEvent, taskId: string) => void
}) {
  return (
    <SortableContext items={tasks.map(t => t._id)} strategy={verticalListSortingStrategy}>
      <div className="flex flex-col gap-4">
        {tasks.map((task, index) => {
          const isPinned = index === 0
          const content = (
            <SortableTaskItem
              key={task._id}
              task={task}
              isPinned={isPinned}
              onTaskClick={onTaskClick}
            />
          )

          // Wrap the first task in the sticky container
          if (isPinned) {
            return (
              <PinnedTaskWrapper key={task._id}>
                {content}
              </PinnedTaskWrapper>
            )
          }

          return content
        })}
      </div>
    </SortableContext>
  )
}

// ============================================================================
// Main App Component
// ============================================================================
function App() {
  const tasks = useQuery(api.tasks.list)
  const addTask = useMutation(api.tasks.add)
  const reorderTask = useMutation(api.tasks.reorder)
  const [text, setText] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  // Auto-resize textarea up to 3 lines
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto'

    // Calculate line height (approximately 20px for text-sm with leading-relaxed)
    const lineHeight = 24
    const maxHeight = lineHeight * 3 + 16 // 3 lines + padding

    // Set the height, capped at max
    const newHeight = Math.min(textarea.scrollHeight, maxHeight)
    textarea.style.height = `${newHeight}px`
  }, [text])

  // Sensors with activation constraint to prevent accidental drags
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleSubmit = async (e?: React.FormEvent, atTop = false) => {
    e?.preventDefault()
    if (!text.trim()) return
    await addTask({ text, atTop })
    setText('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      // Shift+Enter creates a new line, Enter submits
      if (e.shiftKey) {
        return // Let the default behavior create a new line
      }
      e.preventDefault()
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
      navigate({ to: '/tasks/$taskId', params: { taskId } })
    }
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id || !tasks) return

    const oldIndex = tasks.findIndex((t) => t._id === active.id)
    const newIndex = tasks.findIndex((t) => t._id === over.id)

    // Calculate the new position value
    const reorderedTasks = arrayMove(tasks, oldIndex, newIndex)
    let newPosition: number

    if (newIndex === 0) {
      // Moving to top - position before the (now) second item
      newPosition = (reorderedTasks[1]?.position ?? 0) - 1
    } else if (newIndex === reorderedTasks.length - 1) {
      // Moving to bottom - position after the (now) second-to-last item
      newPosition = (reorderedTasks[reorderedTasks.length - 2]?.position ?? 0) + 1
    } else {
      // Moving to middle - position between neighbors
      const prevPos = reorderedTasks[newIndex - 1]?.position ?? 0
      const nextPos = reorderedTasks[newIndex + 1]?.position ?? 0
      newPosition = (prevPos + nextPos) / 2
    }

    await reorderTask({ id: active.id as Id<"tasks">, newPosition })
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  // Find the currently dragged task for the overlay
  const activeTask = activeId ? tasks?.find(t => t._id === activeId) : null

  return (
    <div className="flex flex-col h-screen bg-background text-foreground font-sans">
      {/* Task List Area */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        <div className="max-w-4xl mx-auto pl-12 pr-4">
          {tasks === undefined ? (
            <div className="flex items-center justify-center text-muted-foreground py-20">
              Loading tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex items-center justify-center text-muted-foreground py-20">
              No tasks yet. Start by typing below!
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <TaskList
                tasks={tasks}
                onTaskClick={handleTaskClick}
              />

              {/* Drag Overlay - the floating card that follows the cursor */}
              <DragOverlay>
                {activeTask ? (
                  <div className="relative">
                    <TaskCard
                      task={activeTask}
                      isPinned={tasks.findIndex(t => t._id === activeId) === 0}
                      isOverlay
                    />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-border bg-card/50 backdrop-blur-md">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a new task... (Shift+Enter for new line)"
            rows={1}
            className="flex-1 bg-muted border border-input rounded-2xl pl-4 pr-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all placeholder:text-muted-foreground resize-none overflow-y-auto leading-relaxed scrollbar-gutter-stable"
          />

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full shrink-0">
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
    </div>
  )
}
