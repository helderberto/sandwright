it('gets 30 seconds, since spawning processes slows down under load', ({ task }) => {
  expect(task.timeout).toBe(30_000);
});
