import { useState, useEffect, useRef } from 'react';
import { Plus, FileText } from 'lucide-react';
import { supabase, Note } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { NoteEditor } from '../components/NoteEditor';

export function Notes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!user) return;

    loadNotes();

    const channel = supabase
      .channel('notes_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setNotes((prev) => [payload.new as Note, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            const updatedNote = payload.new as Note;
            setNotes((prev) =>
              prev.map((note) =>
                note.id === updatedNote.id ? updatedNote : note
              )
            );
            if (selectedNote?.id === updatedNote.id) {
              setSelectedNote(updatedNote);
            }
          } else if (payload.eventType === 'DELETE') {
            setNotes((prev) => prev.filter((note) => note.id !== payload.old.id));
            if (selectedNote?.id === payload.old.id) {
              setSelectedNote(null);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, [user, selectedNote?.id]);

  const loadNotes = async () => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setNotes(data);
      if (data.length > 0 && !selectedNote) {
        setSelectedNote(data[0]);
      }
    }
  };

  const handleCreateNote = async () => {
    const { data, error } = await supabase
      .from('notes')
      .insert({
        title: 'Untitled Note',
        content: '',
        author_id: user!.id,
      })
      .select()
      .single();

    if (!error && data) {
      setSelectedNote(data);
    }
  };

  const handleUpdateNote = (content: string, title: string) => {
    if (!selectedNote) return;

    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }

    updateTimeoutRef.current = setTimeout(async () => {
      await supabase
        .from('notes')
        .update({ content, title })
        .eq('id', selectedNote.id);
    }, 500);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={handleCreateNote}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Note
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {notes.length === 0 ? (
            <div className="p-6 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No notes yet</p>
              <p className="text-gray-400 text-xs mt-1">
                Create your first note to get started
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {notes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                    selectedNote?.id === note.id ? 'bg-blue-50' : ''
                  }`}
                >
                  <h3 className="font-medium text-gray-900 mb-1 line-clamp-1">
                    {note.title || 'Untitled'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {formatDate(note.created_at)}
                  </p>
                  {note.content && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {note.content}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <NoteEditor note={selectedNote} onUpdate={handleUpdateNote} />
    </div>
  );
}
