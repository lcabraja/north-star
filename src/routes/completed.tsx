import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useState, useMemo } from 'react'
import { format, startOfDay, isSameDay, subDays, eachDayOfInterval } from 'date-fns'
import { Search, Filter, Calendar, Clock, CheckCircle2, ArrowLeft, ChevronDown, LayoutGrid } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card } from '@/components/ui/card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Link } from '@tanstack/react-router'
import { Id } from '@/convex/_generated/dataModel'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/completed')({
  component: CompletedTasksPage,
})

function CompletedTasksPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [projectSearch, setProjectSearch] = useState('')
  const [isProjectPopoverOpen, setIsProjectPopoverOpen] = useState(false)
  const [projectId, setProjectId] = useState<Id<'projects'> | undefined>(undefined)
  
  const completedTasks = useQuery(api.tasks.listCompleted, { projectId })
  const projects = useQuery(api.projects.list, { includeCompleted: true })

  const currentProject = projects?.find(p => p._id === projectId)

  const filteredProjects = useMemo(() => {
    if (!projects) return []
    return projects.filter(p => p.name.toLowerCase().includes(projectSearch.toLowerCase()))
  }, [projects, projectSearch])

  const filteredTasks = useMemo(() => {
    if (!completedTasks) return []
    return completedTasks.filter(task => 
      task.text.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [completedTasks, searchQuery])

  const groupedTasks = useMemo(() => {
    const groups: Record<string, typeof filteredTasks> = {}
    filteredTasks.forEach(task => {
      if (!task.completedAt) return
      const date = format(new Date(task.completedAt), 'yyyy-MM-dd')
      if (!groups[date]) groups[date] = []
      groups[date].push(task)
    })
    Object.values(groups).forEach(group => {
      group.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    })
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredTasks])

  const contributionData = useMemo(() => {
    if (!completedTasks) return []
    const days = eachDayOfInterval({
      start: subDays(new Date(), 365),
      end: new Date()
    })
    
    return days.map(day => {
      const dayTasks = completedTasks.filter(t => 
        t.completedAt && isSameDay(new Date(t.completedAt), day)
      )
      return {
        date: day,
        count: dayTasks.length,
        time: dayTasks.reduce((acc, t) => acc + (t.totalTimeSpent ?? 0), 0)
      }
    })
  }, [completedTasks])

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const hours = Math.floor(minutes / 60)
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    return `${minutes}m`
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-3xl font-bold">Completed Tasks</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 rounded-xl border-none bg-muted/50 focus:bg-muted transition-colors"
              />
            </div>

            <Popover open={isProjectPopoverOpen} onOpenChange={setIsProjectPopoverOpen}>
              <PopoverTrigger asChild>
                <Button 
                  variant="outline" 
                  className="rounded-xl border-none bg-muted/50 hover:bg-muted transition-all gap-2 px-4 h-10 font-medium min-w-[140px] justify-between"
                >
                  <div className="flex items-center gap-2 truncate">
                    <LayoutGrid className="w-4 h-4 text-muted-foreground" />
                    <span className="truncate">
                      {currentProject?.name ?? 'All Projects'}
                    </span>
                  </div>
                  <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform duration-200", isProjectPopoverOpen && "rotate-180")} />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-2" align="end" sideOffset={8}>
                <div className="flex flex-col gap-1">
                  <div className="relative mb-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Find project..."
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      className="h-8 pl-8 text-xs rounded-lg bg-muted/30 border-none focus:bg-muted/50 transition-colors"
                    />
                  </div>
                  
                  <ScrollArea className="h-full max-h-[300px]">
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant={!projectId ? 'secondary' : 'ghost'}
                        size="sm"
                        className="justify-start gap-2 h-9 text-xs"
                        onClick={() => {
                          setProjectId(undefined)
                          setIsProjectPopoverOpen(false)
                        }}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" /> All Projects
                      </Button>
                      
                      <div className="h-px bg-border my-1" />
                      
                      {filteredProjects.map(p => (
                        <Button
                          key={p._id}
                          variant={projectId === p._id ? 'secondary' : 'ghost'}
                          size="sm"
                          className="justify-start gap-2 h-9 text-xs group"
                          onClick={() => {
                            setProjectId(p._id)
                            setIsProjectPopoverOpen(false)
                          }}
                        >
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full transition-colors",
                            projectId === p._id ? "bg-primary" : "bg-primary/30 group-hover:bg-primary"
                          )} />
                          <span className="truncate">{p.name}</span>
                        </Button>
                      ))}
                      
                      {filteredProjects.length === 0 && (
                        <div className="py-4 text-center text-[10px] text-muted-foreground italic">
                          No projects found
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        {/* Contribution Graph */}
        <Card className="p-6 bg-card/50 backdrop-blur-sm border-border">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Activity in the last year
            </h2>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
              <span>Less</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 rounded-sm bg-muted/30" />
                <div className="w-3 h-3 rounded-sm bg-green-900/40" />
                <div className="w-3 h-3 rounded-sm bg-green-700/60" />
                <div className="w-3 h-3 rounded-sm bg-green-500/80" />
                <div className="w-3 h-3 rounded-sm bg-green-400" />
              </div>
              <span>More</span>
            </div>
          </div>
          <div className="relative">
            <div className="flex gap-1 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-border">
              <div className="grid grid-flow-col grid-rows-7 gap-1">
                {contributionData.map((day, i) => (
                  <div
                    key={i}
                    className={cn(
                      'w-[11px] h-[11px] rounded-[2px] transition-colors',
                      day.count === 0 ? 'bg-muted/20' :
                      day.count < 2 ? 'bg-green-900/40' :
                      day.count < 4 ? 'bg-green-700/60' :
                      day.count < 7 ? 'bg-green-500/80' : 'bg-green-400'
                    )}
                    title={`${format(day.date, 'MMM d, yyyy')}: ${day.count} tasks, ${formatDuration(day.time)}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Task List grouped by day */}
        <ScrollArea className="h-[calc(100vh-400px)]">
          <div className="space-y-8">
            {groupedTasks.map(([date, tasks]) => (
              <section key={date} className="space-y-4">
                <div className="flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-md py-2 z-10 border-b border-border/50">
                  <h3 className="font-semibold flex items-center gap-2">
                    {isSameDay(new Date(date), new Date()) ? 'Today' : format(new Date(date), 'EEEE, MMM d')}
                  </h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground font-medium">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-blue-500" />
                      {formatDuration(tasks.reduce((acc, t) => acc + (t.totalTimeSpent ?? 0), 0))}
                    </span>
                  </div>
                </div>
                
                <div className="grid gap-3">
                  {tasks.map(task => {
                    const lineCount = task.text.trim().split('\n').length
                    const isOneLiner = lineCount === 1
                    
                    return (
                      <div key={task._id} className="group p-4 rounded-2xl bg-card border border-border/50 hover:border-border transition-all">
                        <div className={cn(
                          "flex items-center justify-between gap-4",
                          isOneLiner ? "min-h-[3rem]" : "items-start"
                        )}>
                          <p className={cn(
                            "text-sm md:text-base leading-relaxed line-through text-muted-foreground decoration-2",
                            isOneLiner && "text-lg font-medium"
                          )}>
                            {task.text}
                          </p>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[10px] font-bold text-muted-foreground/60 whitespace-nowrap bg-muted px-2.5 py-1 rounded-full uppercase tracking-wider">
                              {format(new Date(task.completedAt ?? 0), 'p')}
                            </span>
                            {task.totalTimeSpent ? (
                              <span className="text-[10px] font-bold text-blue-500/70 whitespace-nowrap bg-blue-500/5 px-2.5 py-1 rounded-full border border-blue-500/10 uppercase tracking-wider flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDuration(task.totalTimeSpent)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
            {groupedTasks.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mb-4 opacity-20" />
                <p>No completed tasks found.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

