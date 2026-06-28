"use client";

import { useEffect, useState, useCallback } from "react";

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  assignee: string;
  createdAt: string;
}

const COLUMNS = [
  { key: "backlog", label: "Backlog" },
  { key: "in_progress", label: "In Progress" },
  { key: "review", label: "Review" },
  { key: "done", label: "Done" },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const fetchTasks = useCallback(() => {
    fetch("/api/tasks").then((r) => r.json()).then(setTasks);
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  async function createTask(data: { title: string; description: string; assignee: string }) {
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    fetchTasks();
    setShowModal(false);
  }

  async function moveTask(taskId: string, newStatus: string) {
    await fetch("/api/tasks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, status: newStatus }),
    });
    fetchTasks();
  }

  function handleDragStart(id: string) {
    setDraggedId(id);
  }

  function handleDrop(status: string) {
    if (draggedId) {
      moveTask(draggedId, status);
      setDraggedId(null);
    }
  }

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Task Board</h2>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-accent text-white text-sm font-medium rounded-lg hover:bg-accent-dim transition-colors"
        >
          + New Task
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {COLUMNS.map((col) => (
          <div
            key={col.key}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col.key)}
            className="min-h-[60vh]"
          >
            <div className="flex items-center gap-2 mb-3 px-1">
              <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider">{col.label}</h3>
              <span className="text-xs text-text-muted bg-bg-hover px-1.5 py-0.5 rounded">
                {tasks.filter((t) => t.status === col.key).length}
              </span>
            </div>
            <div className="space-y-2">
              {tasks
                .filter((t) => t.status === col.key)
                .map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task.id)}
                    className="bg-bg-card border border-border rounded-lg p-3 cursor-grab active:cursor-grabbing hover:border-border-light transition-colors"
                  >
                    <p className="text-sm font-medium mb-1">{task.title}</p>
                    {task.description && (
                      <p className="text-xs text-text-muted mb-2 line-clamp-2">{task.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        task.assignee === "Tyrion"
                          ? "bg-purple/20 text-purple"
                          : "bg-blue/20 text-blue"
                      }`}>
                        {task.assignee}
                      </span>
                      <span className="text-xs text-text-muted">
                        {new Date(task.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {showModal && <NewTaskModal onClose={() => setShowModal(false)} onCreate={createTask} />}
    </div>
  );
}

function NewTaskModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (data: { title: string; description: string; assignee: string }) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("Operator");

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-bg-card border border-border rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-4">New Task</h3>
        <div className="space-y-3">
          <input
            placeholder="Task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent"
          />
          <textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent resize-none"
          />
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent"
          >
            <option value="Operator">Operator</option>
            <option value="Tyrion">Tyrion</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-sm text-text-muted hover:text-text transition-colors">
            Cancel
          </button>
          <button
            onClick={() => title && onCreate({ title, description, assignee })}
            className="px-4 py-2 bg-accent text-white text-sm font-medium rounded-lg hover:bg-accent-dim transition-colors"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
