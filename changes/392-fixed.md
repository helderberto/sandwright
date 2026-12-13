A run stopped with Ctrl-C while it waits on the shared preflight, or on the base commit's CI result, now ends at once. It no longer starts the checks itself, which could take 30 to 50 minutes.
