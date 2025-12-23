import { useEffect, useRef, useState } from 'react'
import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { useQuery, useMutation } from 'convex/react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  GripVertical,
  Monitor,
  Moon,
  Pin,
  Send,
  Sun,
  Trash2,
  MoreHorizontal,
  CheckCircle2,
  Edit2,
  FolderPlus,
  LayoutGrid,
  History,
  Pencil,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { TaskMarkdown } from '@/components/task-markdown'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useTheme } from '@/components/theme-provider'
import { cn } from '@/lib/utils'

type Task = {
  _id: Id<'tasks'>
  _creationTime: number
  text: string
  position?: number
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      projectId: (search.projectId as string) || undefined,
    }
  },
  component: App,
})

// -----------------------------------------------------------------------------
// Presentational: Task Card
// -----------------------------------------------------------------------------
function TaskCard({
  task,
  isPinned = false,
  isDragging = false,
  isOverlay = false,
  onTaskClick,
}: {
  task: Task
  isPinned?: boolean
  isDragging?: boolean
  isOverlay?: boolean
  onTaskClick?: (e: React.MouseEvent, id: Id<'tasks'>) => void
}) {
  const allLines = task.text.replace(/\r\n/g, '\n').split('\n')
  const isMultiline = allLines.length > 1
  const isTruncated = allLines.length > 3
  const previewLines = allLines.slice(0, 3)
  if (isTruncated && previewLines.length > 0) {
    previewLines[previewLines.length - 1] = `${previewLines[previewLines.length - 1]} …`
  }
  const previewText = previewLines.join('\n')

  return (
    <div
      className={cn(
        'group rounded-2xl p-4 border cursor-pointer select-none relative transition-[background-color,border-color,box-shadow,color] duration-200 ease-out',
        isPinned
          ? 'bg-rose-500 text-white border-rose-600 shadow-lg shadow-rose-500/20'
          : 'bg-card hover:bg-accent/50 border-border shadow-sm',
        isOverlay && 'shadow-2xl ring-2 ring-primary/30 scale-[1.02]',
        isDragging && 'opacity-0'
      )}
      onClick={(e) => onTaskClick?.(e, task._id)}
    >
      <div className="flex justify-between items-start gap-4">
        {isMultiline ? (
          <TaskMarkdown
            text={previewText}
            className={cn(
              'flex-1 text-sm md:text-base leading-relaxed break-words',
              'max-w-none prose prose-p:my-2 prose-headings:mb-4 prose-headings:mt-6 prose-pre:bg-transparent prose-pre:p-0',
              isPinned ? 'prose-invert font-semibold' : 'prose-slate dark:prose-invert'
            )}
          />
        ) : (
          <p
            className={cn(
              'text-sm md:text-base leading-relaxed break-words flex-1 whitespace-pre-wrap',
              isPinned && 'font-semibold'
            )}
          >
            {previewText}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between mt-2">
        <span
          className={cn(
            'text-[10px] transition-colors duration-200',
            isPinned ? 'text-rose-100' : 'text-muted-foreground'
          )}
        >
          {new Date(task._creationTime).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        <div className="flex items-center gap-2">
          {isPinned ? (
            <Pin className="w-3 h-3 text-rose-100 fill-current" />
          ) : (
            <span
              className={cn(
                'text-[10px] italic transition-opacity duration-200',
                'text-muted-foreground opacity-0 group-hover:opacity-100'
              )}
            >
              Cmd + Click to focus
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Sortable List Item
// -----------------------------------------------------------------------------
function SortableTaskItem({
  task,
  isPinned,
  onTaskClick,
  onDelete,
  onPin,
  onFocus,
  onComplete,
}: {
  task: Task
  isPinned: boolean
  onTaskClick: (e: React.MouseEvent, id: Id<'tasks'>) => void
  onDelete: (id: Id<'tasks'>) => void
  onPin: (id: Id<'tasks'>) => void
  onFocus: (id: Id<'tasks'>) => void
  onComplete: (id: Id<'tasks'>) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id, disabled: isPinned })

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition: transform ? 'transform 200ms ease-out' : transition,
  }

  return (
    <div ref={setNodeRef} style={style} className="group relative">
      {!isPinned && (
        <button
          {...attributes}
          {...listeners}
          className={cn(
            'absolute -left-10 top-1/2 -translate-y-1/2 p-2 rounded-md',
            'opacity-0 group-hover:opacity-100 transition-opacity duration-200',
            'cursor-grab active:cursor-grabbing hover:bg-accent/50',
            'text-muted-foreground hover:text-foreground'
          )}
          aria-label="Drag to reorder"
        >
          <GripVertical className="w-5 h-5" />
        </button>
      )}

      <div className={cn(
        'absolute -right-10 top-1/2 -translate-y-1/2',
        'opacity-0 group-hover:opacity-100 transition-opacity duration-200'
      )}>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-md"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-2" align="center" side="bottom" sideOffset={5}>
            <div className="flex flex-col gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="justify-start gap-2 h-8"
                onClick={() => onComplete(task._id)}
              >
                <CheckCircle2 className="w-4 h-4 text-green-500" /> Done
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start gap-2 h-8"
                onClick={() => onPin(task._id)}
              >
                <Pin className="w-4 h-4 text-rose-500" /> Pin
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start gap-2 h-8"
                onClick={() => onFocus(task._id)}
              >
                <Edit2 className="w-4 h-4 text-blue-500" /> Edit
              </Button>
              <div className="h-px bg-border my-1" />
              <Button
                variant="ghost"
                size="sm"
                className="justify-start gap-2 h-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => onDelete(task._id)}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <TaskCard
        task={task}
        isPinned={isPinned}
        isDragging={isDragging}
        onTaskClick={onTaskClick}
      />
    </div>
  )
}

// -----------------------------------------------------------------------------
// Main App
// -----------------------------------------------------------------------------
function App() {
  const { projectId } = Route.useSearch()
  const currentProjectId = projectId as Id<'projects'> | undefined

  const queryTasks = useQuery(api.tasks.list, { projectId: currentProjectId })
  const projects = useQuery(api.projects.list, {})

  const addTask = useMutation(api.tasks.add)
  const reorderTask = useMutation(api.tasks.reorder)
  const deleteTask = useMutation(api.tasks.remove)
  const completeTask = useMutation(api.tasks.complete)
  const createProject = useMutation(api.projects.create)
  const updateProject = useMutation(api.projects.update)
  const completeProject = useMutation(api.projects.complete)

  const projectStats = useQuery(
    api.tasks.getProjectStats,
    currentProjectId ? { projectId: currentProjectId } : 'skip'
  )

  const [orderedTasks, setOrderedTasks] = useState<Task[]>([])
  const [activeId, setActiveId] = useState<Id<'tasks'> | null>(null)
  const [text, setText] = useState('')
  const [newProjectName, setNewProjectName] = useState('')
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [editingProjectId, setEditingProjectId] = useState<Id<'projects'> | null>(null)
  const [editProjectName, setEditProjectName] = useState('')

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const pinnedRef = useRef<HTMLDivElement>(null)
  const [pinnedHeight, setPinnedHeight] = useState(0)
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const currentProject = projects?.find(p => p._id === currentProjectId)

  // Track height of pinned task to offset the list
  useEffect(() => {
    if (pinnedRef.current) {
      setPinnedHeight(pinnedRef.current.offsetHeight)
    }
  }, [orderedTasks[0]])

  // Improved sync effect to handle new items and order changes
  useEffect(() => {
    if (!queryTasks) return
    setOrderedTasks(queryTasks as Task[])
  }, [queryTasks])

  // Auto-resize textarea up to 3 lines
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    const lineHeight = 24
    const maxHeight = lineHeight * 3 + 12
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`
  }, [text])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleSubmit = async (e?: React.FormEvent, atTop = false) => {
    e?.preventDefault()
    if (!text.trim()) return
    await addTask({ text, atTop, projectId: currentProjectId })
    setText('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      if (e.shiftKey) return
      e.preventDefault()
      if (e.metaKey || e.ctrlKey) {
        handleSubmit(undefined, true)
      } else {
        handleSubmit()
      }
    }
  }

  const handleTaskClick = (e: React.MouseEvent, taskId: Id<'tasks'>) => {
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault()
      handlePinTask(taskId)
      navigate({ to: '/tasks/$taskId', params: { taskId } })
    } else if (taskId === orderedTasks[0]?._id) {
      navigate({ to: '/tasks/$taskId', params: { taskId } })
    }
  }

  const handlePinTask = async (taskId: Id<'tasks'>) => {
    if (orderedTasks.length < 2) return
    const currentMin = orderedTasks[0].position ?? 0
    await reorderTask({ id: taskId, newPosition: currentMin - 1 })
  }

  const handleFocusTask = (taskId: Id<'tasks'>) => {
    navigate({ to: '/tasks/$taskId', params: { taskId } })
  }

  const handleDeleteTask = async (taskId: Id<'tasks'>) => {
    await deleteTask({ id: taskId })
  }

  const handleCompleteTask = async (taskId: Id<'tasks'>) => {
    await completeTask({ id: taskId })
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as Id<'tasks'>)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id || orderedTasks.length === 0) {
      setActiveId(null)
      return
    }

    const oldIndex = orderedTasks.findIndex((t) => t._id === active.id)
    const newIndex = orderedTasks.findIndex((t) => t._id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    // Don't allow reordering into the pinned spot (index 0)
    if (newIndex === 0) {
      setActiveId(null)
      return
    }

    const newOrder = arrayMove(orderedTasks, oldIndex, newIndex)
    setOrderedTasks(newOrder)

    let newPosition: number
    if (newIndex === newOrder.length - 1) {
      newPosition = (newOrder[newOrder.length - 2]?.position ?? 0) + 1
    } else {
      const prev = newOrder[newIndex - 1]?.position ?? 0
      const next = newOrder[newIndex + 1]?.position ?? 0
      newPosition = (prev + next) / 2
    }

    await reorderTask({ id: active.id as Id<'tasks'>, newPosition })

    setTimeout(() => {
      setActiveId(null)
    }, 200)
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  const activeTask = activeId
    ? orderedTasks.find((t) => t._id === activeId) ?? null
    : null

  // In "All Tasks" view (no projectId), don't show a pinned task
  const pinnedTask = currentProjectId ? orderedTasks[0] : null
  const regularTasks = currentProjectId ? orderedTasks.slice(1) : orderedTasks

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const hours = Math.floor(minutes / 60)
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    return `${minutes}m`
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Pinned Task - Fixed at top */}
      {pinnedTask && (
        <div
          ref={pinnedRef}
          className="fixed top-0 left-0 right-0 z-50 bg-background pt-4 pb-4 px-4"
        >
          <div className="max-w-4xl mx-auto px-12 relative">
            <div className="absolute -top-[100vh] left-0 right-0 h-[100vh] bg-background pointer-events-none" />
            <div className="absolute top-full left-0 right-0 h-8 bg-gradient-to-b from-background to-transparent pointer-events-none" />
            <SortableTaskItem
              task={pinnedTask}
              isPinned={true}
              onTaskClick={handleTaskClick}
              onDelete={handleDeleteTask}
              onPin={handlePinTask}
              onFocus={handleFocusTask}
              onComplete={handleCompleteTask}
            />
          </div>
        </div>
      )}

      {/* Task List */}
      <div
        className="p-4 pb-32"
        style={{ paddingTop: pinnedTask ? `${pinnedHeight + 16}px` : '1rem' }}
      >
        <div className="max-w-4xl mx-auto px-12">
          {queryTasks === undefined ? (
            <div className="flex items-center justify-center text-muted-foreground py-20">
              Loading tasks...
            </div>
          ) : regularTasks.length === 0 && !pinnedTask ? (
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
              <SortableContext
                items={regularTasks.map((t) => t._id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-4">
                  {regularTasks.map((task) => (
                    <SortableTaskItem
                      key={task._id}
                      task={task}
                      isPinned={false}
                      onTaskClick={handleTaskClick}
                      onDelete={handleDeleteTask}
                      onPin={handlePinTask}
                      onFocus={handleFocusTask}
                      onComplete={handleCompleteTask}
                    />
                  ))}
                </div>
              </SortableContext>

              <DragOverlay
                dropAnimation={{
                  duration: 200,
                  easing: 'ease-out',
                }}
              >
                {activeTask ? (
                  <div className="relative">
                    <TaskCard
                      task={activeTask}
                      isPinned={false}
                      isOverlay
                    />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}
        </div>
      </div>

      {/* Input Area - Fixed at bottom */}
      <div className="fixed bottom-0 left-0 right-0 p-4 border-t border-border bg-card/80 backdrop-blur-md z-[100]">
        <div className="absolute left-4 bottom-4 flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full shrink-0">
                {theme === 'light' && <Sun className="w-4 h-4 text-orange-500" />}
                {theme === 'dark' && <Moon className="w-4 h-4 text-blue-400" />}
                {theme === 'system' && <Monitor className="w-4 h-4 text-slate-400" />}
                <span className="sr-only">Toggle theme</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-40 p-2" align="start" side="top" sideOffset={8}>
              <div className="flex flex-col gap-1">
                <Button
                  variant={theme === 'light' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start gap-2"
                  onClick={() => setTheme('light')}
                >
                  <Sun className="w-4 h-4" /> Light
                </Button>
                <Button
                  variant={theme === 'dark' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start gap-2"
                  onClick={() => setTheme('dark')}
                >
                  <Moon className="w-4 h-4" /> Dark
                </Button>
                <Button
                  variant={theme === 'system' ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start gap-2"
                  onClick={() => setTheme('system')}
                >
                  <Monitor className="w-4 h-4" /> System
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <div className="h-8 w-px bg-border mx-2" />

          <Link to="/completed">
            <Button variant="outline" size="icon" className="rounded-full shrink-0">
              <History className="w-4 h-4 text-muted-foreground" />
              <span className="sr-only">Completed Tasks</span>
            </Button>
          </Link>

          <div className="h-8 w-px bg-border mx-2" />

          <Popover open={isCreatingProject} onOpenChange={setIsCreatingProject}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="rounded-full gap-2 px-4 border-dashed hover:border-solid transition-all group">
                <LayoutGrid className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="max-w-[100px] truncate">
                  {currentProject?.name ?? 'All Tasks'}
                </span>
                {currentProjectId && projectStats && (
                  <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-md font-mono text-muted-foreground">
                    {formatDuration(projectStats.totalTimeSpent)}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-2" align="start" side="top" sideOffset={12}>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between px-2 py-1.5">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Projects</span>
                  {currentProjectId && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-green-500 hover:bg-green-500/10 rounded-md"
                      title="Mark Project as Done"
                      onClick={async () => {
                        await completeProject({ id: currentProjectId })
                        navigate({ to: '/', search: { projectId: undefined } })
                      }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                <Button
                  variant={!currentProjectId ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start gap-2 h-9"
                  onClick={() => navigate({ to: '/', search: { projectId: undefined } })}
                >
                  <LayoutGrid className="w-4 h-4" /> All Tasks
                </Button>

                <div className="max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                  {projects?.map(p => (
                    <div key={p._id} className="flex items-center gap-1 group">
                      {editingProjectId === p._id ? (
                        <form
                          className="flex-1 flex gap-2 p-1"
                          onSubmit={async (e) => {
                            e.preventDefault()
                            if (!editProjectName.trim()) return
                            await updateProject({ id: p._id, name: editProjectName })
                            setEditingProjectId(null)
                          }}
                        >
                          <Input
                            autoFocus
                            value={editProjectName}
                            onChange={(e) => setEditProjectName(e.target.value)}
                            className="h-8 text-xs rounded-lg"
                            onBlur={() => setEditingProjectId(null)}
                          />
                        </form>
                      ) : (
                        <>
                          <Button
                            variant={currentProjectId === p._id ? 'secondary' : 'ghost'}
                            size="sm"
                            className="flex-1 justify-start gap-2 h-9 text-left relative overflow-hidden"
                            onClick={() => navigate({ to: '/', search: { projectId: p._id } })}
                          >
                            <div className="w-2 h-2 rounded-full bg-primary/40 group-hover:bg-primary transition-colors" />
                            <span className="flex-1 truncate">{p.name}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg text-muted-foreground hover:text-primary"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingProjectId(p._id)
                              setEditProjectName(p.name)
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                <div className="h-px bg-border my-1" />

                <form
                  className="flex gap-2 p-1"
                  onSubmit={async (e: React.FormEvent) => {
                    e.preventDefault()
                    if (!newProjectName.trim()) return
                    const id = await createProject({ name: newProjectName })
                    setNewProjectName('')
                    setIsCreatingProject(false)
                    navigate({ to: '/', search: { projectId: id } })
                  }}
                >
                  <Input
                    size={1}
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="New..."
                    className="h-8 text-xs rounded-lg bg-muted/30 border-dashed focus:border-solid transition-all"
                  />
                  <Button type="submit" size="icon" className="h-8 w-8 shrink-0 rounded-lg shadow-sm">
                    <FolderPlus className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-w-4xl mx-auto flex gap-2 items-end px-12"
        >
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="New..."
            rows={1}
            className="flex-1 bg-muted border border-input rounded-2xl pl-4 pr-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all placeholder:text-muted-foreground resize-none overflow-y-auto leading-relaxed scrollbar-gutter-stable"
          />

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
