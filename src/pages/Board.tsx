import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { supabase, Task } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';

const COLUMNS = [
  { id: 'idea', title: 'Ideas', color: 'bg-purple-50' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-blue-50' },
  { id: 'done', title: 'Done', color: 'bg-green-50' },
] as const;

export function Board() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewTask, setIsNewTask] = useState(false);

  useEffect(() => {
    if (!user) return;

    loadTasks();

    const channel = supabase
      .channel('tasks_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTasks((prev) => [payload.new as Task, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setTasks((prev) =>
              prev.map((task) =>
                task.id === payload.new.id ? (payload.new as Task) : task
              )
            );
          } else if (payload.eventType === 'DELETE') {
            setTasks((prev) => prev.filter((task) => task.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const loadTasks = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTasks(data);
    }
  };

  const handleCreateTask = () => {
    setSelectedTask(null);
    setIsNewTask(true);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setSelectedTask(task);
    setIsNewTask(false);
    setIsModalOpen(true);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (isNewTask) {
      await supabase.from('tasks').insert({
        title: taskData.title!,
        content: taskData.content || '',
        status: taskData.status || 'idea',
        author_id: user!.id,
      });
    } else if (selectedTask) {
      await supabase
        .from('tasks')
        .update({
          title: taskData.title,
          content: taskData.content,
          status: taskData.status,
        })
        .eq('id', selectedTask.id);
    }
  };

  const handleDeleteTask = async () => {
    if (selectedTask) {
      await supabase.from('tasks').delete().eq('id', selectedTask.id);
    }
  };

  const getTasksByStatus = (status: string) =>
    tasks.filter((task) => task.status === status);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">Board</h1>
            <p className="text-gray-600">Organize and track your tasks</p>
          </div>
          <button
            onClick={handleCreateTask}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Task
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {COLUMNS.map((column) => (
            <div key={column.id} className="flex flex-col">
              <div
                className={`${column.color} rounded-t-xl px-4 py-3 border-b border-gray-200`}
              >
                <h2 className="font-semibold text-gray-900 flex items-center justify-between">
                  {column.title}
                  <span className="text-sm font-normal text-gray-600 bg-white px-2 py-0.5 rounded-full">
                    {getTasksByStatus(column.id).length}
                  </span>
                </h2>
              </div>
              <div className="bg-white rounded-b-xl p-4 space-y-3 min-h-[200px] border border-t-0 border-gray-200">
                {getTasksByStatus(column.id).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onClick={handleEditTask}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={!isNewTask ? handleDeleteTask : undefined}
      />
    </div>
  );
}
