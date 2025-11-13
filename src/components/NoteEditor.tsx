import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Note } from '../lib/supabase';

interface NoteEditorProps {
  note: Note | null;
  onUpdate: (content: string, title: string) => void;
}

export function NoteEditor({ note, onUpdate }: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    } else {
      setTitle('');
      setContent('');
    }
  }, [note]);

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (note) {
      onUpdate(content, newTitle);
    }
  };

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    if (note) {
      onUpdate(newContent, title);
    }
  };

  if (!note) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-2">No note selected</p>
          <p className="text-gray-400 text-sm">
            Select a note from the sidebar or create a new one
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      <div className="border-b border-gray-200 px-6 py-4">
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="w-full text-2xl font-bold text-gray-900 focus:outline-none"
          placeholder="Note title..."
        />
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col border-r border-gray-200">
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
            <p className="text-xs font-medium text-gray-600 uppercase">
              Editor
            </p>
          </div>
          <textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            className="flex-1 px-6 py-4 font-mono text-sm focus:outline-none resize-none"
            placeholder="Start writing in Markdown..."
          />
        </div>

        <div className="flex-1 flex flex-col">
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
            <p className="text-xs font-medium text-gray-600 uppercase">
              Preview
            </p>
          </div>
          <div className="flex-1 px-6 py-4 overflow-y-auto prose prose-sm max-w-none">
            <ReactMarkdown>{content || '*Nothing to preview yet...*'}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
}
