import { render, screen } from '@/test-support/testing-library';

import { NoteBox } from './note-box';

describe('NoteBox', () => {
  describe('Rendering', () => {
    it('shows the note under a label, focused for typing', () => {
      render(<NoteBox note="Use v2" onNote={vi.fn()} />);

      const box = screen.getByLabelText('Note for the next pass');
      expect(box).toHaveValue('Use v2');
      expect(box).toHaveFocus();
    });
  });

  describe('User Interactions', () => {
    it('reports what is typed', async () => {
      const onNote = vi.fn();
      const { user } = render(<NoteBox note="" onNote={onNote} />);

      await user.type(screen.getByLabelText('Note for the next pass'), 'a');

      expect(onNote).toHaveBeenCalledWith('a');
    });
  });
});
