it('keeps the default 5 seconds, so a slow unit test shows up', ({ task }) => {
  expect(task.timeout).toBe(5_000);
});
