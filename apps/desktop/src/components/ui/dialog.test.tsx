// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderWithUser } from '@/test/render';
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from './dialog';

it('ENV-04-T02 opens a labeled dialog and returns focus after Escape', async () => {
  const { user } = renderWithUser(
    <Dialog>
      <DialogTrigger>Read report</DialogTrigger>
      <DialogContent>
        <DialogTitle>Training report</DialogTitle>
        <DialogDescription>Recruits completed training.</DialogDescription>
      </DialogContent>
    </Dialog>
  );
  await user.tab();
  const trigger = screen.getByRole('button', { name: 'Read report' });
  expect(trigger).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(
    await screen.findByRole('dialog', { name: 'Training report' })
  ).toHaveAccessibleDescription('Recruits completed training.');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});
